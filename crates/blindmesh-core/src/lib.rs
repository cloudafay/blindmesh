//! BlindMesh Core: Deterministic Rust/WASM engine for privacy-preserving federated hiring.

pub mod matcher;
pub mod receipt;
pub mod scrubber;
pub mod sha256;

use serde::{Deserialize, Serialize};
use thiserror::Error;

pub use matcher::{BlindMatchResult, CandidateProfile, EmployerRole, SalaryVerdict, evaluate_blind_match};
pub use receipt::{ReceiptVerification, verify_receipt};
pub use scrubber::{ScrubReport, VaultSecrets, scan_prompt_injections, scrub_text};
pub use sha256::sha256_hex;

/// Structured errors returned by JSON entry points.
#[derive(Debug, Error)]
pub enum CoreError {
    #[error("invalid JSON input: {0}")]
    InvalidJson(#[from] serde_json::Error),
}

#[derive(Debug, Deserialize)]
struct BatchMatchRequest {
    candidate: CandidateProfile,
    roles: Vec<EmployerRole>,
}

#[derive(Debug, Serialize)]
struct BatchMatchResponse {
    ok: bool,
    results: Vec<BlindMatchResult>,
}

#[derive(Debug, Deserialize)]
struct ScrubRequest {
    text: String,
    #[serde(default)]
    secrets: VaultSecrets,
}

#[derive(Debug, Deserialize)]
struct VerifyReceiptRequest {
    canonical_payload: String,
    expected_sha256: String,
}

/// Evaluates a candidate vault against multiple employer roles, sorted by merit descending.
pub fn evaluate_batch_json(input_json: &str) -> Result<String, CoreError> {
    let req: BatchMatchRequest = serde_json::from_str(input_json)?;
    let mut results: Vec<BlindMatchResult> = req
        .roles
        .iter()
        .map(|role| evaluate_blind_match(&req.candidate, role))
        .collect();
    results.sort_by_key(|r| std::cmp::Reverse(r.merit_score));
    let response = BatchMatchResponse { ok: true, results };
    Ok(serde_json::to_string(&response)?)
}

/// Scrubs arbitrary candidate text against vault secrets and returns a JSON report.
pub fn scrub_text_json(input_json: &str) -> Result<String, CoreError> {
    let req: ScrubRequest = serde_json::from_str(input_json)?;
    let report = scrub_text(&req.text, &req.secrets);
    Ok(serde_json::to_string(&report)?)
}

/// Verifies a SHA-256 receipt seal from JSON input.
pub fn verify_receipt_json(input_json: &str) -> Result<String, CoreError> {
    let req: VerifyReceiptRequest = serde_json::from_str(input_json)?;
    let result = verify_receipt(&req.canonical_payload, &req.expected_sha256);
    Ok(serde_json::to_string(&result)?)
}

// ---------------------------------------------------------------------------
// Minimal zero-dependency WebAssembly linear-memory ABI (wasm32-unknown-unknown)
// ---------------------------------------------------------------------------

#[cfg(target_arch = "wasm32")]
mod wasm_ffi {
    use super::*;

    /// Allocates `len` bytes inside WASM linear memory for host UTF-8 writes.
    #[unsafe(no_mangle)]
    pub extern "C" fn bm_alloc(len: usize) -> *mut u8 {
        let mut buf = Vec::<u8>::with_capacity(len);
        let ptr = buf.as_mut_ptr();
        std::mem::forget(buf);
        ptr
    }

    /// Frees a buffer previously allocated by `bm_alloc` or returned by a `bm_*` function.
    ///
    /// # Safety
    /// `ptr` and `len` must match a live allocation produced by this module.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn bm_dealloc(ptr: *mut u8, len: usize) {
        if !ptr.is_null() && len > 0 {
            // SAFETY: caller guarantees ptr/len came from bm_alloc or pack_string.
            let _ = unsafe { Vec::from_raw_parts(ptr, len, len) };
        }
    }

    /// Evaluates candidate vault vs. employer roles. Returns packed `(ptr << 32) | len`.
    ///
    /// # Safety
    /// `ptr..ptr+len` must point to valid UTF-8 bytes inside linear memory.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn bm_evaluate_batch(ptr: *const u8, len: usize) -> u64 {
        let input = unsafe { read_str(ptr, len) };
        let output = match evaluate_batch_json(input) {
            Ok(json) => json,
            Err(err) => error_json(&err.to_string()),
        };
        pack_string(output)
    }

    /// Scrubs text against vault secrets. Returns packed `(ptr << 32) | len`.
    ///
    /// # Safety
    /// `ptr..ptr+len` must point to valid UTF-8 bytes inside linear memory.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn bm_scrub_text(ptr: *const u8, len: usize) -> u64 {
        let input = unsafe { read_str(ptr, len) };
        let output = match scrub_text_json(input) {
            Ok(json) => json,
            Err(err) => error_json(&err.to_string()),
        };
        pack_string(output)
    }

    /// Verifies a SHA-256 receipt. Returns packed `(ptr << 32) | len`.
    ///
    /// # Safety
    /// `ptr..ptr+len` must point to valid UTF-8 bytes inside linear memory.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn bm_verify_receipt(ptr: *const u8, len: usize) -> u64 {
        let input = unsafe { read_str(ptr, len) };
        let output = match verify_receipt_json(input) {
            Ok(json) => json,
            Err(err) => error_json(&err.to_string()),
        };
        pack_string(output)
    }

    /// Computes SHA-256 hex digest of UTF-8 input. Returns packed `(ptr << 32) | len`.
    ///
    /// # Safety
    /// `ptr..ptr+len` must point to valid UTF-8 bytes inside linear memory.
    #[unsafe(no_mangle)]
    pub unsafe extern "C" fn bm_sha256(ptr: *const u8, len: usize) -> u64 {
        let input = unsafe { read_str(ptr, len) };
        pack_string(sha256_hex(input.as_bytes()))
    }

    unsafe fn read_str<'a>(ptr: *const u8, len: usize) -> &'a str {
        if ptr.is_null() || len == 0 {
            return "";
        }
        // SAFETY: host writes valid UTF-8 bytes into bm_alloc buffer before invoking FFI.
        let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
        std::str::from_utf8(slice).unwrap_or("")
    }

    fn pack_string(s: String) -> u64 {
        let mut bytes = s.into_bytes();
        bytes.shrink_to_fit();
        let ptr = bytes.as_mut_ptr() as u32 as u64;
        let len = bytes.len() as u32 as u64;
        std::mem::forget(bytes);
        (ptr << 32) | len
    }

    fn error_json(msg: &str) -> String {
        serde_json::json!({ "ok": false, "error": msg }).to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn batch_json_sorts_roles_by_merit_score_descending() {
        let input = r#"{
            "candidate": {
                "secrets": {"full_name": "Mustafa Yardim", "city": "Istanbul"},
                "min_salary_usd": 100000,
                "years_experience": 5,
                "work_mode_preference": "remote",
                "skills": ["Rust", "WebAssembly", "Go"],
                "evidence_summary": "Name: Mustafa Yardim\nShipped Rust WebAssembly sandboxes from Istanbul."
            },
            "roles": [
                {
                    "role_id": "low-fit",
                    "employer_name": "Legacy Corp",
                    "employer_origin": "https://legacy.example",
                    "title": "Java Architect",
                    "salary_min_usd": 80000,
                    "salary_max_usd": 90000,
                    "min_years": 6,
                    "work_mode": "onsite",
                    "required_skills": ["Java", "Spring"],
                    "preferred_skills": ["Oracle"]
                },
                {
                    "role_id": "high-fit",
                    "employer_name": "Nordic Forge",
                    "employer_origin": "https://nordic.example",
                    "title": "Rust & WASM Engineer",
                    "salary_min_usd": 110000,
                    "salary_max_usd": 140000,
                    "min_years": 3,
                    "work_mode": "remote",
                    "required_skills": ["Rust", "WebAssembly"],
                    "preferred_skills": ["Go"]
                }
            ]
        }"#;

        let out = evaluate_batch_json(input).expect("valid batch json");
        let parsed: serde_json::Value = serde_json::from_str(&out).expect("valid output json");
        assert_eq!(parsed["ok"], true);
        assert_eq!(parsed["results"][0]["role_id"], "high-fit");
        assert_eq!(parsed["results"][0]["merit_score"], 100);
        assert_eq!(parsed["results"][0]["salary_verdict"], "STRONG_OVERLAP");
        assert!(!out.contains("Mustafa"));
        assert!(!out.contains("Istanbul"));
    }
}
