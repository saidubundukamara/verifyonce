# VerifyOnce Data Retention Policy

**Last Updated:** January 2025
**Effective Date:** [To be determined at launch]
**Document Owner:** Data Protection Officer
**Review Frequency:** Annually

## Purpose

This Data Retention Policy establishes guidelines for how long VerifyOnce retains personal data and other information. This policy ensures compliance with:
- GDPR Article 5(1)(e) - Storage limitation principle
- AML/KYC regulatory requirements (typically 5-7 years)
- Other applicable data protection laws

## Scope

This policy applies to:
- All personal data collected and processed by VerifyOnce
- All employees, contractors, and third-party processors
- All systems, databases, and storage locations
- Both digital and physical records

## General Principles

### 1. Storage Limitation

**We retain data only as long as necessary for:**
- The purposes for which it was collected
- Compliance with legal obligations
- Legitimate business interests
- Resolution of disputes

### 2. Regular Review

- Data retention periods are reviewed annually
- Outdated or unnecessary data is identified and deleted
- Automated deletion processes are implemented where possible
- Manual review for complex cases

### 3. Secure Deletion

When data reaches end of retention:
- **Secure deletion** from all systems and backups
- **Overwriting** methods for sensitive data
- **Cryptographic erasure** where encryption keys are destroyed
- **Audit trail** of deletion activities

### 4. Legal Holds

Data may be retained beyond normal periods if:
- Subject to litigation or legal proceedings
- Regulatory investigation ongoing
- Specific legal requirement mandates retention
- User has pending data subject rights request

---

## Retention Schedules by Data Category

### 1. User Account Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Email address | Active account + 30 days | Contract | Secure deletion |
| Phone number | Active account + 30 days | Contract | Secure deletion |
| Wallet address | Active account + 30 days (hash remains on blockchain) | Contract | Off-chain data deleted |
| Authentication logs | 2 years | Legitimate interest (security) | Automated deletion |
| Account preferences | Active account + 30 days | Contract | Secure deletion |

**Triggering Events:**
- Account deletion requested by user
- Account inactive for 3+ years (with 30 days notice)
- Terms violation (account terminated)

**Exceptions:**
- Financial transaction records retained per AML requirements (see Section 3)
- Fraud-related data may be retained longer (see Section 8)

### 2. Identity Verification Documents

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Government-issued ID (passport, license) | **7 years** after last verification | Legal obligation (AML/KYC) | Encrypted deletion |
| Proof of address documents | **7 years** after last verification | Legal obligation (AML/KYC) | Encrypted deletion |
| Selfie photos (biometric) | **90 days** or account deletion (whichever is sooner) | Explicit consent | Secure overwrite |
| Extracted ID data (name, DOB, ID number) | **7 years** after last verification | Legal obligation (AML/KYC) | Encrypted deletion |
| Document metadata (upload date, file hash) | **7 years** | Legal obligation | Secure deletion |

**Rationale:**
- **7-year retention:** Standard AML/KYC compliance requirement (Bank Secrecy Act, EU 5AMLD)
- **90-day biometric limit:** Balances operational needs with privacy (GDPR Article 9, Illinois BIPA)

**User Rights:**
- Users can request deletion after 7-year compliance period
- Biometric data deleted immediately after verification (unless dispute pending)
- Documents encrypted; keys destroyed upon deletion (cryptographic erasure)

### 3. Financial and Transaction Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Payment records (verification fees) | **7 years** from transaction | Legal obligation (tax, AML) | Secure deletion |
| Refund records | **7 years** from refund | Legal obligation | Secure deletion |
| Invoices and receipts | **7 years** from issue | Legal obligation | Secure deletion |
| Payment method (last 4 digits only) | **7 years** | Legal obligation | Secure deletion |
| Fraud/chargeback records | **10 years** | Legitimate interest | Secure deletion |

**Rationale:**
- IRS requires 7 years for tax records (US)
- VAT records: 6-10 years depending on jurisdiction (EU)
- AML compliance: 5-7 years
- Fraud prevention: Extended retention justified

### 4. Verification and Attestation Records

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Verification results | **7 years** after verification | Legal obligation (AML) | Secure deletion |
| AML screening results | **7 years** | Legal obligation | Secure deletion |
| Risk scores | **7 years** | Legal obligation | Secure deletion |
| KYC provider responses | **7 years** | Legal obligation | Secure deletion |
| Attestation issuance records | **7 years** | Legal obligation | Secure deletion |
| Attestation hashes (on-chain) | **Permanent** (blockchain immutability) | Contract | Off-chain data deleted only |
| Attestation metadata (IPFS) | Active attestation + 7 years | Contract | IPFS unpinning |

**Important:**
- Blockchain attestation hashes are immutable and permanent
- All personally identifiable data stored off-chain and deletable
- Only cryptographic hash remains on-chain after deletion

### 5. Audit Logs and Security Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Access logs | **7 years** | Legitimate interest (security, compliance) | Automated deletion |
| Authentication logs | **2 years** | Legitimate interest (security) | Automated deletion |
| Security incident logs | **7 years** | Legitimate interest (security) | Secure deletion |
| Document access logs | **7 years** | Legitimate interest (compliance) | Automated deletion |
| Attestation sharing logs | **7 years** | Legal obligation, legitimate interest | Automated deletion |
| API usage logs | **2 years** | Legitimate interest | Automated deletion |
| Error logs (with PII) | **90 days** | Legitimate interest | Automated deletion |
| Error logs (anonymized) | **2 years** | Legitimate interest | Automated deletion |

**Purpose:**
- Security monitoring and incident response
- Compliance audits and regulatory reporting
- Fraud detection and prevention
- System performance and debugging

### 6. Communications Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Customer support tickets | **3 years** from resolution | Legitimate interest | Secure deletion |
| Live chat transcripts | **2 years** | Legitimate interest | Automated deletion |
| Email correspondence | **3 years** | Legitimate interest | Secure deletion |
| Push notifications sent | **1 year** | Legitimate interest | Automated deletion |
| Marketing emails | Unsubscribe + **30 days** | Consent | Immediate deletion |
| Consent records | **7 years** (proof of consent) | Legal obligation | Secure deletion |

**Marketing Data:**
- Immediate removal from marketing lists upon unsubscribe
- Consent records retained as proof (GDPR requirement)
- Marketing preferences: deleted with account

### 7. Analytics and Usage Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Usage analytics (with PII) | **26 months** | Legitimate interest | Automated deletion |
| Anonymized analytics | **Indefinite** (cannot re-identify) | Not personal data | N/A |
| A/B test data | **1 year** | Legitimate interest | Automated deletion |
| Feature usage statistics | **2 years** | Legitimate interest | Automated deletion |
| Performance metrics | **2 years** | Legitimate interest | Automated deletion |
| Error tracking | **1 year** | Legitimate interest | Automated deletion |

**Analytics Retention Rationale:**
- 26 months aligns with Google Analytics data retention limits
- Longer periods needed for year-over-year comparisons
- Anonymization removes personal data classification

### 8. Fraud and Compliance Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| Fraud alerts and flags | **10 years** | Legitimate interest (fraud prevention) | Secure deletion |
| Suspicious Activity Reports (SAR) | **5 years** from filing | Legal obligation | Secure deletion |
| Rejected verifications (fraud) | **10 years** | Legitimate interest | Secure deletion |
| Sanctions screening results | **7 years** | Legal obligation | Secure deletion |
| PEP screening results | **7 years** | Legal obligation | Secure deletion |
| Terminated account records | **10 years** | Legitimate interest (prevent re-registration) | Secure deletion |

**Extended Retention Justified:**
- Fraud patterns often span years
- Prevent fraudsters from re-registering
- Regulatory expectations for fraud monitoring
- Protecting legitimate users

### 9. Third-Party Data

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|------------------|-------------|-----------------|
| KYC provider reports (Civic, SumSub, Onfido) | **7 years** | Legal obligation | Secure deletion |
| Payment processor data | Per processor's policy | Contract | Controlled by processor |
| Privy authentication data | Per Privy's policy | Contract | Controlled by Privy |
| Blockchain transaction data | **Permanent** (public blockchain) | Contract | Cannot delete (public ledger) |

**Third-Party Responsibilities:**
- Each processor subject to Data Processing Agreement (DPA)
- Processors must comply with our retention requirements
- We verify processor compliance annually

### 10. Backups and Disaster Recovery

| Data Type | Retention Period | Deletion Method |
|-----------|------------------|-----------------|
| Daily backups | **30 days** | Automated rotation |
| Weekly backups | **90 days** | Automated rotation |
| Monthly backups | **1 year** | Automated rotation |
| Annual backups | **7 years** | Secure deletion |

**Backup Data Deletion:**
- User deletion requests honored in backups:
  - **Immediate:** Flagged for deletion in active systems
  - **Automatic:** Purged from backups as they rotate
  - **Maximum:** Deleted within 90 days from all backups

**Recovery vs. Privacy:**
- Backups necessary for business continuity
- Restoration triggers deletion reprocessing
- Users notified if restored from backup

---

## Automated Deletion Processes

### 1. Scheduled Deletion Jobs

**Daily Jobs:**
- Expired session data
- Temporary verification files
- Error logs older than 90 days

**Weekly Jobs:**
- Biometric data older than 90 days
- Marketing data post-unsubscribe
- Inactive temporary accounts

**Monthly Jobs:**
- Expired user accounts (inactive 3+ years, after notice)
- Rotated backup deletion
- Anonymization of old analytics

**Annual Jobs:**
- Document retention reviews
- Compliance record archival
- Policy compliance audits

### 2. Deletion Triggers

**User-Initiated:**
- Account deletion request → 30 days processing
- Consent withdrawal → Immediate for marketing, 30 days for other
- Data portability request → Export provided, no deletion

**System-Initiated:**
- Account inactive 3+ years → 30-day warning, then deletion
- Verification expired 7+ years → Automated archival
- Biometric data 90 days → Automated deletion

**Admin-Initiated:**
- Terms violation → Account termination, data flagged
- Fraud detection → Retain for extended period
- Legal hold → Suspend automated deletion

### 3. Deletion Verification

**Audit Trails:**
- All deletions logged (what, when, by whom)
- Quarterly deletion audits
- Annual compliance review

**Verification Checks:**
- Deleted data not recoverable from primary systems
- Backup rotation verified
- Third-party processors confirm deletion

---

## Special Considerations

### 1. Right to Erasure ("Right to be Forgotten")

**User Requests:**
- Users can request deletion at any time
- Evaluated against legal obligations and legitimate interests
- Response within 30 days

**Grounds for Refusal:**
- AML/KYC retention requirements (must retain 7 years)
- Ongoing legal proceedings
- Fraud investigation
- Compliance with legal obligation

**Partial Erasure:**
- Delete what's not legally required
- Minimize retained data
- Restrict processing to storage only

### 2. Blockchain Data

**Challenge:** Blockchain is immutable

**Our Solution:**
- **On-Chain:** Only attestation hash stored (not personal data)
- **Off-Chain:** All personal data in deletable systems
- **Result:** Deleting off-chain data effectively anonymizes on-chain hash

**GDPR Compliance:**
- Hashes alone are not personal data (cannot reverse to identify individual)
- Deletion of off-chain data satisfies right to erasure
- Cryptographic proofs remain functional without personal data

### 3. Child Data

**Enhanced Protection:**
- Children's data (under 16 EU, under 13 US) subject to stricter limits
- Deleted immediately if discovered without parental consent
- Parental requests honored immediately (within 7 days)

### 4. Data Breach Response

**In case of breach:**
- Affected data flagged for review
- Retention periods may be extended for investigation
- Deletion may be delayed until incident resolved
- Users notified of any impact on their data

---

## Roles and Responsibilities

### Data Protection Officer (DPO)
- Owns this policy
- Approves retention period changes
- Conducts annual reviews
- Reports compliance to management

### Engineering Team
- Implements automated deletion
- Maintains secure deletion procedures
- Ensures backup rotation
- Monitors deletion job success

### Compliance Team
- Monitors regulatory changes
- Updates retention requirements
- Conducts compliance audits
- Manages legal holds

### Customer Support
- Processes user deletion requests
- Verifies identity for requests
- Tracks request resolution
- Ensures 30-day SLA

---

## Compliance and Monitoring

### 1. Regular Audits

**Quarterly Reviews:**
- Deletion job success rates
- User request processing times
- Backup retention compliance
- Third-party processor compliance

**Annual Reviews:**
- Retention period appropriateness
- Regulatory requirement changes
- Policy effectiveness
- System capability assessment

### 2. Reporting

**Monthly Reports:**
- Deletion requests received and processed
- Automated deletion volumes
- Failed deletion investigations
- Data volume trends

**Annual Reports:**
- Policy compliance summary
- Regulatory changes impact
- Recommendations for improvements
- Executive summary for board

### 3. Training

**All Staff:**
- Annual data protection training
- Retention policy overview
- How to handle user requests

**Technical Staff:**
- Secure deletion procedures
- Backup management
- Encryption and cryptographic erasure

**Support Staff:**
- User request handling
- Identity verification for requests
- Escalation procedures

---

## Policy Updates

This policy is reviewed and updated:
- **Annually** as scheduled
- **As needed** when regulations change
- **After incidents** if gaps identified

**Update Process:**
1. DPO proposes changes
2. Legal review
3. Technical feasibility assessment
4. Executive approval
5. Staff training
6. Implementation
7. User notification (if material changes)

---

## Related Policies

- [Privacy Policy](./privacy-policy.md) - How we collect and use data
- [Data Breach Response Plan](./data-breach-response-plan.md) - Incident procedures
- [Records of Processing Activities (ROPA)](./ropa.md) - Processing inventory
- [User Rights Implementation Guide](./user-rights-implementation-guide.md) - Exercising data rights

---

## Contact

**Questions about Data Retention:**
Email: dpo@verifyonce.io

**Request Data Deletion:**
Email: privacy@verifyonce.io
Dashboard: Settings > Privacy > Delete Account

**Report Retention Policy Violations:**
Email: compliance@verifyonce.io

---

**Approved by:**
[Data Protection Officer Name]
[Chief Executive Officer Name]

**Effective Date:** [To be determined at launch]
**Next Review Date:** [Launch date + 1 year]
**Version:** 1.0

---

## Appendix A: Retention Period Summary

| Category | Typical Retention | Legal Basis |
|----------|-------------------|-------------|
| Account data | Active + 30 days | Contract |
| ID documents | 7 years | Legal obligation (AML) |
| Biometric data | 90 days max | Explicit consent |
| Financial records | 7 years | Legal obligation |
| Audit logs | 7 years | Legitimate interest |
| Support tickets | 3 years | Legitimate interest |
| Marketing data | Unsubscribe + 30 days | Consent |
| Analytics | 26 months | Legitimate interest |
| Fraud data | 10 years | Legitimate interest |
| Blockchain hashes | Permanent | Contract (immutable) |

---

## Appendix B: Jurisdiction-Specific Requirements

### United States
- **Tax records:** 7 years (IRS)
- **Bank Secrecy Act:** 5 years minimum (AML)
- **FCRA:** 7 years for adverse action records
- **Illinois BIPA:** Reasonable retention period (we use 90 days)

### European Union
- **GDPR:** Storage limitation principle (Article 5(1)(e))
- **5AMLD:** 5 years for CDD records, 10 years for complex cases
- **VAT records:** 6-10 years depending on member state

### United Kingdom
- **UK GDPR:** Similar to EU GDPR
- **MLR 2017:** 5 years for CDD records
- **Companies Act:** 6-7 years for financial records

### Other Jurisdictions
- Assessed on case-by-case basis
- Local data protection authorities consulted
- Documented in jurisdiction-specific addenda

---

**This policy ensures VerifyOnce complies with data protection laws while meeting regulatory obligations for identity verification and financial services.**
