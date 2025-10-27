# VerifyOnce Data Breach Response Plan

**Last Updated:** January 2025
**Effective Date:** [To be determined at launch]
**Document Owner:** Chief Information Security Officer (CISO) & Data Protection Officer (DPO)
**Review Frequency:** Annually or after any breach incident

---

## Executive Summary

This Data Breach Response Plan outlines VerifyOnce's procedures for detecting, responding to, containing, and recovering from data security incidents, including personal data breaches. This plan ensures compliance with:

- **GDPR Article 33** - 72-hour breach notification to supervisory authority
- **GDPR Article 34** - Individual notification requirements for high-risk breaches
- **CCPA** - California breach notification requirements
- **State Breach Notification Laws** (US) - Various state requirements
- **Other applicable data protection regulations**

**Critical Timeline:** GDPR requires notification to supervisory authority within **72 hours** of becoming aware of a breach.

---

## 1. Definitions

**Personal Data Breach:** A breach of security leading to accidental or unlawful destruction, loss, alteration, unauthorized disclosure of, or access to, personal data.

**Data Breach Severity Levels:**
- **Critical (P1):** Large-scale breach, biometric data, financial data, or high reputational risk
- **High (P2):** Significant breach affecting sensitive data or substantial number of users
- **Medium (P3):** Limited breach with moderate impact
- **Low (P4):** Minimal breach with low risk to individuals

**Supervisory Authority:** Data protection authority with jurisdiction (e.g., ICO for UK, CNIL for France, state regulators for US)

**Data Controller:** VerifyOnce (determines purposes and means of processing)

**Data Processor:** Third parties processing data on our behalf (Civic, SumSub, Onfido, Privy, etc.)

---

## 2. Breach Response Team

### 2.1 Core Team Roles

| Role | Responsibilities | Contact |
|------|------------------|---------|
| **Incident Commander (IC)** | Overall breach response coordination | CISO |
| **Data Protection Officer (DPO)** | GDPR compliance, supervisory authority notification | dpo@verifyonce.io |
| **Chief Information Security Officer (CISO)** | Technical investigation and containment | security@verifyonce.io |
| **Legal Counsel** | Legal advice, litigation considerations | legal@verifyonce.io |
| **Chief Executive Officer (CEO)** | Executive decisions, board notification | [Contact] |
| **Communications Lead** | User notification, PR, media | communications@verifyonce.io |
| **Customer Support Lead** | User inquiries, support ticket management | support@verifyonce.io |
| **Engineering Lead** | Technical remediation, system recovery | engineering@verifyonce.io |

### 2.2 Escalation Matrix

**P1 (Critical):**
- Immediate: IC, CISO, DPO
- Within 1 hour: CEO, Legal Counsel
- Within 2 hours: Communications Lead, Board notification

**P2 (High):**
- Immediate: IC, CISO, DPO
- Within 2 hours: CEO (if after hours, next business day unless escalated)
- Within 4 hours: Legal Counsel, Communications Lead

**P3 (Medium):**
- Immediate: IC, CISO
- Within 4 hours: DPO
- Within 24 hours: Legal Counsel (review)

**P4 (Low):**
- Immediate: IC, CISO
- Within 24 hours: DPO (review)
- Log and monitor, may not require external notification

### 2.3 On-Call Rotation

- 24/7 on-call security engineer
- Primary and secondary on-call DPO
- Escalation hotline: [Number to be established]
- Automated alerting via PagerDuty/OpsGenie

---

## 3. Breach Detection and Identification

### 3.1 Detection Methods

**Automated Monitoring:**
- Intrusion detection systems (IDS)
- Security Information and Event Management (SIEM)
- Database activity monitoring
- API anomaly detection
- Failed authentication alerts
- Unusual data access patterns

**Third-Party Notifications:**
- KYC provider breach notifications
- Cloud provider security alerts
- Payment processor notifications
- Privy authentication alerts

**User Reports:**
- User reports of unauthorized access
- Customer support suspicious activity tickets
- Security@verifyonce.io reports

**Internal Discovery:**
- Security audits and penetration testing
- Employee reports
- Vendor assessments

### 3.2 Initial Assessment (Within 1 Hour)

Upon detection, the on-call security engineer must:

1. **Confirm the incident is a breach**
   - Verify unauthorized access or data loss occurred
   - Rule out false positives

2. **Classify severity (P1-P4)**
   - Number of users affected
   - Type of data compromised (biometric, financial, PII)
   - Potential harm to individuals
   - Reputational risk

3. **Notify Incident Commander**
   - Brief summary of incident
   - Preliminary severity assessment
   - Recommended immediate actions

4. **Preserve evidence**
   - Snapshot affected systems
   - Capture logs
   - Document timeline
   - Do NOT shut down systems prematurely (preserves evidence)

---

## 4. Containment and Mitigation (Hours 1-4)

### 4.1 Immediate Actions

**Within 1 Hour:**
1. **Isolate affected systems** (if safe to do so)
   - Disconnect compromised servers from network
   - Revoke compromised credentials
   - Block malicious IP addresses
   - Disable compromised API keys

2. **Stop data exfiltration** (if ongoing)
   - Block outbound connections to known malicious IPs
   - Suspend suspicious user accounts
   - Revoke stolen access tokens

3. **Preserve evidence**
   - Create system snapshots before remediation
   - Capture memory dumps
   - Save all relevant logs
   - Document actions taken

4. **Notify Breach Response Team**
   - Escalate per severity matrix
   - Brief IC, DPO, CISO immediately
   - Prepare initial incident report

### 4.2 Short-Term Containment (Hours 1-4)

1. **Assess scope of breach**
   - How many users affected?
   - What data types compromised?
   - How was breach executed?
   - Is breach ongoing or historical?

2. **Implement containment measures**
   - Patch vulnerabilities exploited
   - Reset compromised passwords
   - Regenerate API keys
   - Apply emergency security rules

3. **Communicate internally**
   - Brief executive team
   - Inform relevant staff (need-to-know basis)
   - Restrict public statements until approved

4. **Begin documentation**
   - Incident timeline
   - Technical findings
   - Evidence collected
   - Actions taken

### 4.3 Long-Term Containment (Hours 4-24)

1. **Root cause analysis**
   - Forensic investigation
   - Vulnerability assessment
   - Identify attack vectors
   - Determine full scope

2. **Remediation**
   - Apply permanent fixes
   - Strengthen security controls
   - Update access policies
   - Security monitoring enhancements

3. **Validation**
   - Verify breach is fully contained
   - Confirm no ongoing unauthorized access
   - Test security enhancements

---

## 5. GDPR Breach Notification (72-Hour Deadline)

### 5.1 Supervisory Authority Notification (GDPR Article 33)

**Deadline:** Within **72 hours** of becoming aware of the breach

**Notification Required If:**
- Breach is likely to result in a risk to individuals' rights and freedoms
- Personal data has been compromised

**Notification NOT Required If:**
- Breach unlikely to result in risk (e.g., encrypted data, encryption key not compromised)
- Effective technical measures render data unintelligible

#### 5.1.1 Notification Contents (GDPR Article 33(3))

The notification to the supervisory authority must include:

1. **Nature of the breach**
   - Categories of personal data affected (names, IDs, biometric data, etc.)
   - Approximate number of data subjects affected
   - Approximate number of personal data records affected

2. **DPO contact details**
   - Name: [DPO Name]
   - Email: dpo@verifyonce.io
   - Phone: [Number]

3. **Likely consequences**
   - Identity theft risk
   - Financial fraud risk
   - Privacy violation severity
   - Potential harm to individuals

4. **Measures taken and proposed**
   - Immediate containment actions
   - Remediation steps
   - Mitigation measures for affected users
   - Preventive measures for future

#### 5.1.2 Notification Process

**Hour 0-24:**
- DPO leads notification preparation
- IC and CISO provide technical details
- Legal counsel reviews draft
- CEO approves final notification

**Hour 24-48:**
- Submit notification to lead supervisory authority
  - **EU/EEA users:** Authority where VerifyOnce main establishment located
  - **Cross-border:** Other affected authorities notified by lead authority
  - **UK users:** Information Commissioner's Office (ICO)
  - **US users:** Varies by state (see Section 5.3)

**Submission Methods:**
- **EU:** Via supervisory authority's online portal or email
- **UK ICO:** https://ico.org.uk/for-organisations/report-a-breach/
- **US States:** Varies; Attorney General offices

**If Cannot Meet 72-Hour Deadline:**
- Submit what information is available
- Explain reasons for delay
- Provide timeline for remaining information
- Follow up with complete notification

#### 5.1.3 Breach Register (GDPR Article 33(5))

Maintain internal breach register documenting:
- Date and time of breach
- Facts and effects of breach
- Remedial actions taken
- Whether supervisory authority was notified
- Whether individuals were notified
- Rationale for notification decisions

**Retention:** Indefinite (for accountability and compliance proof)

### 5.2 Individual Notification (GDPR Article 34)

**Required When:**
- Breach likely to result in **high risk** to individuals' rights and freedoms

**High Risk Examples:**
- Biometric data exposed
- Financial data compromised
- Identity theft risk
- Government ID numbers exposed
- Data that could lead to discrimination or significant harm

**Deadline:** **Without undue delay** (as soon as reasonably feasible after supervisory authority notification)

**NOT Required If:**
- Appropriate technical measures applied (e.g., encryption rendering data unintelligible)
- Subsequent measures ensure high risk no longer likely
- Would involve disproportionate effort (then public communication instead)

#### 5.2.1 Individual Notification Contents

Must include:
1. **Nature of the breach** (in clear, plain language)
2. **DPO contact details** for more information
3. **Likely consequences** of the breach
4. **Measures taken** to address the breach
5. **Recommendations** for individuals to protect themselves

#### 5.2.2 Notification Methods

**Priority order:**
1. **Email** to registered email address
2. **In-app notification** when user logs in
3. **Dashboard banner** prominently displayed
4. **SMS** (if phone number available)
5. **Public communication** (if individual notification disproportionate)

**Communication Principles:**
- Clear, plain language (avoid technical jargon)
- Transparent about what happened
- Specific about what data was affected
- Actionable steps for users
- Contact for questions and support

**Sample Notification Template:**
```
Subject: Important Security Notice - Action Required

Dear [User Name],

We are writing to inform you of a security incident that may have affected your personal information.

WHAT HAPPENED:
On [DATE], we discovered that [BRIEF DESCRIPTION OF BREACH]. We immediately took action to secure our systems and are working with cybersecurity experts to investigate.

WHAT INFORMATION WAS INVOLVED:
The following types of your information may have been accessed:
- [List data types: name, government ID, etc.]

WHAT WE ARE DOING:
- [Containment actions]
- [Security enhancements]
- [Investigation status]

WHAT YOU SHOULD DO:
1. [Specific action 1, e.g., monitor financial accounts]
2. [Specific action 2, e.g., enable 2FA]
3. [Specific action 3, e.g., watch for phishing]

We are offering [REMEDIATION, e.g., free credit monitoring for 12 months].

FOR MORE INFORMATION:
Contact our Data Protection Officer:
Email: dpo@verifyonce.io
Phone: [NUMBER]
Support: https://verifyonce.io/breach-support

We sincerely apologize for this incident and are committed to protecting your information.

[SIGNATURE]
VerifyOnce Team
```

### 5.3 US State Breach Notification Laws

**General Requirements (varies by state):**
- **California (CCPA):** Notification without unreasonable delay
- **New York (SHIELD Act):** "Most expedient time possible"
- **Other states:** Typically "without unreasonable delay" or "as soon as practicable"

**Notification Recipients:**
- Affected individuals
- State Attorney General (for many states)
- Consumer reporting agencies (if >1,000 individuals in some states)

**Triggering Events:**
- Varies by state; generally unauthorized access to unencrypted personal information
- "Personal information" definition varies (name + SSN, financial account, etc.)

**Our Approach:**
- Follow most stringent requirement (typically California)
- Notify all affected US users simultaneously
- Consult legal counsel for multi-state breaches

---

## 6. Investigation and Forensics

### 6.1 Forensic Investigation (Days 1-7)

**Objectives:**
1. Determine root cause
2. Identify full scope of breach
3. Assess data compromised
4. Collect evidence for potential legal action

**Activities:**
- **Digital forensics:** Analyze compromised systems, logs, network traffic
- **Malware analysis:** If malware involved, reverse engineer
- **Timeline reconstruction:** Establish attacker's actions
- **Vulnerability assessment:** Identify exploited weaknesses

**External Assistance:**
- Engage third-party cybersecurity firm (if critical)
- Law enforcement notification (FBI, Secret Service for significant breaches)
- Cyber insurance provider notification

### 6.2 Evidence Preservation

**Chain of custody:**
- Document all evidence collected
- Maintain integrity of evidence (hashes, timestamps)
- Limit access to evidence
- Prepare for potential litigation or regulatory inquiry

**Retention:**
- Breach-related evidence: Retain for **10 years** minimum
- Forensic reports: Indefinite retention
- Regulatory correspondence: Indefinite retention

---

## 7. Recovery and Remediation

### 7.1 System Recovery (Days 3-14)

1. **Restore from clean backups** (if necessary)
   - Verify backups are not compromised
   - Restore to last known good state
   - Validate integrity before going live

2. **Apply security patches**
   - Patch vulnerabilities exploited
   - Update all dependencies
   - Harden configurations

3. **Enhance monitoring**
   - Implement additional security controls
   - Increase logging and alerting
   - Deploy honeypots or deception technology

4. **Return to operations**
   - Gradual restoration of services
   - Monitor closely for anomalies
   - Maintain incident response team availability

### 7.2 User Remediation

**Offer affected users:**
1. **Credit monitoring services** (1-2 years) for financial data breaches
2. **Identity theft protection** for high-risk breaches
3. **Priority customer support** dedicated channel for breach-related inquiries
4. **Account security review** free security audit of their account
5. **Fee waivers** (if appropriate, e.g., re-verification fees waived)

**Communication:**
- Regular updates on investigation progress
- Clear instructions for protective measures
- Dedicated FAQ and support resources
- Transparency about timeline and findings

---

## 8. Post-Incident Activities

### 8.1 Post-Incident Review (Within 30 Days)

**Conduct lessons-learned session:**
- What happened and why?
- What worked well in response?
- What could be improved?
- Root cause analysis
- Timeline review

**Participants:**
- Breach Response Team
- Relevant technical staff
- External consultants (if engaged)

**Deliverables:**
- Post-incident report
- Action items for improvements
- Updated runbooks and procedures
- Training needs identification

### 8.2 Remediation Follow-Up

**30 days post-breach:**
- Verify all remediation actions completed
- Confirm no ongoing unauthorized access
- Review effectiveness of new security controls

**90 days post-breach:**
- Security posture assessment
- Penetration testing
- Third-party security audit (if critical breach)

**6 months post-breach:**
- Review breach metrics (affected users, costs, etc.)
- Measure effectiveness of user remediation efforts
- Update risk assessments

### 8.3 Policy and Procedure Updates

- Update this Breach Response Plan based on lessons learned
- Revise security policies and procedures
- Update training materials
- Communicate changes to all staff

### 8.4 Regulatory Follow-Up

- Respond to any supervisory authority inquiries
- Provide updates if requested
- Cooperate with investigations
- Implement any mandated changes

---

## 9. Training and Exercises

### 9.1 Staff Training

**All Employees (Annual):**
- Data protection basics
- How to recognize and report security incidents
- Breach response procedures overview

**Technical Staff (Bi-annual):**
- Incident detection and response
- Evidence preservation
- Secure system recovery

**Breach Response Team (Quarterly):**
- Plan review and updates
- Role-specific training
- Coordination procedures

### 9.2 Tabletop Exercises

**Frequency:** Bi-annual

**Objectives:**
- Test breach response procedures
- Identify gaps in plan
- Train team members
- Improve coordination

**Scenarios:**
- Ransomware attack encrypting user documents
- Unauthorized API access exposing user data
- Third-party processor breach (e.g., Civic, SumSub)
- Insider threat (employee exfiltration)
- Cloud infrastructure misconfiguration

**Documentation:**
- Exercise report
- Lessons learned
- Plan updates

---

## 10. Third-Party Breach Response

### 10.1 Processor Breach Notification

**Data Processing Agreements (DPAs) require:**
- Processors notify us of breaches **without undue delay**
- Processors cooperate with investigation
- Processors assist with notification obligations

**Our Response When Processor Breached:**
1. **Immediate:** Assess if our users' data affected
2. **Within 4 hours:** Determine if GDPR notification required
3. **Within 24 hours:** Initiate our breach response plan (if applicable)
4. **Within 72 hours:** Notify supervisory authority (if required)

**Processors we monitor:**
- Civic, SumSub, Onfido (KYC providers)
- Privy (authentication)
- Arweave (storage)
- Helius, QuickNode (blockchain)
- Payment processors

### 10.2 Supply Chain Monitoring

- Regular vendor security assessments
- Monitor vendor breach disclosures
- Incident notification requirements in contracts
- Quarterly vendor security reviews

---

## 11. Communication Strategy

### 11.1 Internal Communication

**Principle:** Need-to-know basis during investigation

**Communication Channels:**
- Breach Response Team: Dedicated Slack channel (private)
- Executive Team: Direct briefings by IC and DPO
- All Staff: After external notifications (prevent leaks)

**Messaging:**
- Factual, no speculation
- Emphasize confidentiality
- Limit details until confirmed
- Coordinated messaging only

### 11.2 External Communication

#### Users
- Email notification (template in Section 5.2.2)
- In-app messaging
- Dedicated FAQ page
- Support resources and hotline

#### Regulators
- Formal breach notification (GDPR Article 33)
- Ongoing updates as requested
- Cooperation with investigations

#### Media and Public
- **Only after user notification**
- Coordinated PR statement approved by CEO and Legal
- Prepared Q&A for PR team
- No speculation or blame

**Communications Lead responsibilities:**
- Draft all public statements
- Coordinate with Legal counsel
- Manage media inquiries
- Monitor social media

**Press Release Template (if needed):**
```
VerifyOnce Security Incident Update

[DATE] - VerifyOnce discovered a security incident on [DATE] that may have affected customer information. We immediately took action to secure our systems and launched a comprehensive investigation.

[Brief description of incident]

We are notifying affected customers and providing [remediation offered]. We have notified appropriate regulatory authorities and are cooperating fully with law enforcement.

We take the security of customer information extremely seriously and are implementing additional measures to prevent future incidents.

For more information: https://verifyonce.io/security-incident
Contact: communications@verifyonce.io

###
```

#### Partners and Integration Applications
- Notify partner applications if their users affected
- Provide technical details to assist their response
- Coordinate messaging to avoid confusion

---

## 12. Legal and Regulatory Considerations

### 12.1 Legal Counsel Involvement

**When to engage legal counsel:**
- Any P1 (Critical) or P2 (High) breach
- Before any public statements
- Before regulatory notifications (review draft)
- If litigation risk exists

**Legal counsel advises on:**
- Regulatory notification requirements
- Litigation risk and attorney-client privilege
- Evidence preservation for litigation
- Public statements and admissions
- User remediation offers (avoid admission of liability)

### 12.2 Law Enforcement

**When to notify:**
- Criminal activity suspected (hacking, insider threat)
- Organized crime or nation-state actors
- Required by law

**Authorities to consider:**
- FBI (cybercrime division)
- Secret Service (financial crimes)
- Local law enforcement
- Interpol (international incidents)

**Coordination:**
- Legal counsel coordinates law enforcement engagement
- Preserve evidence for law enforcement
- Balance investigation with notification deadlines

### 12.3 Cyber Insurance

**Notification:**
- Notify cyber insurance carrier immediately (P1/P2 breaches)
- Follow carrier's breach response requirements
- Coordinate with carrier-approved vendors (forensics, PR, legal)

**Coverage typically includes:**
- Forensic investigation costs
- Legal fees
- Regulatory fines and penalties
- User notification costs
- Credit monitoring services
- PR and crisis management
- Business interruption losses

---

## 13. Documentation and Record Keeping

### 13.1 Required Documentation

1. **Incident Log**
   - Timeline of events
   - Actions taken
   - Decisions made and by whom

2. **Breach Notification Records**
   - Copies of all notifications sent (users, regulators, partners)
   - Dates and methods of notification
   - Recipient lists

3. **Investigation Reports**
   - Forensic analysis results
   - Root cause analysis
   - Technical findings

4. **Communications**
   - Internal communications
   - External statements
   - Media coverage

5. **Remediation Evidence**
   - Proof of containment
   - Security enhancements implemented
   - Validation testing results

6. **Costs and Impacts**
   - Financial costs (investigation, remediation, notifications, etc.)
   - User impacts (number affected, data compromised)
   - Business impacts (downtime, reputation, etc.)

### 13.2 Retention

- All breach-related records: **10 years** minimum
- Regulatory correspondence: **Indefinite**
- Forensic evidence: **Indefinite**

---

## 14. Contacts and Resources

### 14.1 Internal Contacts

| Role | Name | Email | Phone (24/7) |
|------|------|-------|--------------|
| Incident Commander | [TBD] | ic@verifyonce.io | [TBD] |
| Data Protection Officer | [TBD] | dpo@verifyonce.io | [TBD] |
| CISO | [TBD] | ciso@verifyonce.io | [TBD] |
| Legal Counsel | [TBD] | legal@verifyonce.io | [TBD] |
| CEO | [TBD] | ceo@verifyonce.io | [TBD] |
| Communications Lead | [TBD] | communications@verifyonce.io | [TBD] |

### 14.2 External Contacts

**Supervisory Authorities:**
- **EU Lead Authority:** [To be determined based on main establishment]
- **UK ICO:** https://ico.org.uk | +44 (0)303 123 1113
- **Irish DPC:** https://dataprotection.ie | +353 (0)761 104 800
- **California AG:** https://oag.ca.gov/privacy | (916) 445-9555

**Law Enforcement:**
- **FBI Cyber Division:** https://www.fbi.gov/investigate/cyber | 1-800-CALL-FBI
- **Secret Service:** https://www.secretservice.gov | (202) 406-5708
- **Local Law Enforcement:** [To be determined based on office location]

**Cybersecurity Vendors:**
- **Incident Response Firm:** [To be contracted]
- **Forensics Firm:** [To be contracted]
- **PR/Crisis Management:** [To be contracted]

**Cyber Insurance:**
- **Insurance Provider:** [Policy to be obtained]
- **Claims Contact:** [TBD]
- **Policy Number:** [TBD]

### 14.3 Useful Resources

- GDPR Article 33 Breach Notification: https://gdpr.eu/article-33-processing-activities/
- ICO Breach Reporting Guidance: https://ico.org.uk/for-organisations/report-a-breach/
- NIST Cybersecurity Framework: https://www.nist.gov/cyberframework
- ENISA Breach Notification Guidelines: https://www.enisa.europa.eu/

---

## 15. Plan Maintenance

### 15.1 Review Schedule

- **Annual review:** Update contacts, procedures, regulatory changes
- **Post-incident review:** After any breach (lessons learned)
- **Regulatory change:** When new laws or guidance issued
- **Organizational change:** When team structure or systems change significantly

### 15.2 Version Control

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | January 2025 | Initial version | DPO |
|  |  |  |  |

---

**Approved By:**
- Data Protection Officer: _________________ Date: _______
- Chief Information Security Officer: _________________ Date: _______
- Chief Executive Officer: _________________ Date: _______

**Next Review Date:** [Launch date + 12 months]

---

**This plan is confidential and should only be shared with authorized personnel and external parties as necessary for breach response.**
