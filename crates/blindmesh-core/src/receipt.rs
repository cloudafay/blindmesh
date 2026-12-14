//! Tamper-evident Blind Merit Receipt sealing and 1-byte drift verification.

use serde::{Deserialize, Serialize};

use crate::sha256::sha256_hex;

/// Verification outcome for a sealed Blind Merit Receipt.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReceiptVerification {
    pub verified: bool,
    pub expected_sha256: String,
    pub computed_sha256: String,
    pub byte_length: usize,
}

/// Verifies whether `canonical_payload` still matches `expected_sha256` byte-for-byte.
#[must_use]
pub fn verify_receipt(canonical_payload: &str, expected_sha256: &str) -> ReceiptVerification {
    let computed = sha256_hex(canonical_payload.as_bytes());
    let normalized_expected = expected_sha256.trim().to_ascii_lowercase();
    let verified = !normalized_expected.is_empty() && computed == normalized_expected;
    ReceiptVerification {
        verified,
        expected_sha256: normalized_expected,
        computed_sha256: computed,
        byte_length: canonical_payload.len(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verifies_untampered_and_rejects_one_byte_tamper() {
        let payload = r#"{"role_id":"aurora-rust-01","merit_score":92,"salary_verdict":"STRONG_OVERLAP"}"#;
        let seal = sha256_hex(payload.as_bytes());

        let ok = verify_receipt(payload, &seal);
        assert!(ok.verified);

        let tampered_payload =
            r#"{"role_id":"aurora-rust-01","merit_score":93,"salary_verdict":"STRONG_OVERLAP"}"#;
        let bad = verify_receipt(tampered_payload, &seal);
        assert!(!bad.verified);
        assert_ne!(bad.computed_sha256, bad.expected_sha256);
    }
}
