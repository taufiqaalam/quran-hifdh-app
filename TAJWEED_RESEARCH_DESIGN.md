# Tajweed Analysis — Research Programme Design

**Status:** Design only — not implemented.
**Goal:** Evaluate whether reliable tajweed feedback can be developed without falsely claiming accuracy.
**Guard:** No production tajweed score until independently validated.

---

## 1. Scope Decision: Narrow Pilot First

**Do not attempt all tajweed rules.** Start with one narrowly measurable rule.

### Recommended Pilot: Madd (elongation) duration

**Why madd?**
- Measurable in the time domain — clear onset/offset
- Well-defined in tajweed literature (2, 4, or 6 harakat)
- Reasonable to validate with timing extraction alone
- Lower risk than makharij (articulation point) classification

**Not in pilot:** Ghunnah, qalqalah, idgham, ikhfa, iqlab, makharij — each would require labelled training data and per-rule classifiers.

---

## 2. Target Rules — Detectability Classification

| Rule | Detectable from text? | Detectable from audio? | Pilot inclusion |
|------|----------------------|----------------------|-----------------|
| Madd duration (2/4/6 harakat) | No (must measure) | Yes — timing extraction | ✅ Pilot |
| Ghunnah duration | No | Possibly — nasal resonance analysis | ❌ Future |
| Qalqalah characteristics | No | Possibly — burst detection | ❌ Future |
| Idgham (merging) | Predictable from text | Partially — coarticulation | ❌ Future |
| Ikhfa (concealment) | Predictable from text | Very difficult | ❌ Future |
| Iqlab (conversion) | Predictable from text | Would need validation | ❌ Future |
| Makharij distinctions | Some predictable | Very difficult — phonetic analysis | ❌ Future |
| Stopping/starting rules | Predictable from text | Not needed for MVP | ❌ Future |

**Key finding:** Most rules are *text-predictable* (a human or LLM can state the rule from the ayah) but *audio-unverifiable* without significant acoustic modelling investment.

---

## 3. Research Architecture

```
User audio → Preprocessing (noise gate, normalisation)
                  ↓
        Forced alignment (MFA / Montreal Forced Aligner)
                  ↓
        Phoneme-level segmentation
                  ↓
        Per-phoneme duration extraction
                  ↓
        Rule-specific classifier (e.g. madd timer)
                  ↓
        Confidence threshold check
                  ↓
        Feedback generation (cautious wording)
```

### Component evaluation

| Component | Options | Recommendation |
|-----------|---------|---------------|
| Forced alignment | MFA (Montreal), PocketSphinx, Whisper timestamps | MFA — best Arabic support, open-source |
| Phoneme recognition | Custom model, Whisper fine-tune, Wav2Vec2 | Wav2Vec2-XLSR fine-tuned on Arabic Quranic data |
| Timing extraction | Duration from aligned segments | Simple — measure start-to-end per phoneme |
| Rule classifier | Rule-based (thresholds), ML classifier | Rule-based for pilot (transparent, auditable) |
| Confidence thresholds | Statistical from labelled data | Set per-rule via ROC analysis |

### What we will NOT build in pilot
- End-to-end "tajweed score" — misleading and unvalidated
- Neural network that claims to detect "correct tajweed" — black-box, unverifiable
- Real-time feedback — adds latency and complexity without validation

---

## 4. Dataset Requirements

### Minimum viable dataset for madd pilot

| Dimension | Requirement |
|-----------|-------------|
| Reciters | Minimum 10 (5 male, 5 female) |
| Age groups | Adults only for pilot (18-60) |
| Accents | Egyptian, Gulf, Levantine at minimum |
| Recording environment | Quiet room (phone recording acceptable) |
| Correct examples | 200+ madd-containing ayat per reciter, teacher-verified |
| Deliberately incorrect | 100+ ayat with shortened/lengthened madd per reciter |
| Ayat selection | Focus on madd munfasil, muttasil, lazim, arid |

### Teacher labels

| Field | Description |
|-------|-------------|
| Ayah reference | Surah + ayah number |
| Reciter ID | Anonymous identifier |
| Word index | Which word contains the madd |
| Madd type | Munfasil / Muttasil / Lazim / Arid |
| Expected harakat | 2, 4, or 6 |
| Measured harakat | Teacher's manual measurement |
| Teacher ID | Anonymous |
| Confidence | Certain / Probable / Unsure |
| Environment noise level | Clean / Some noise / Noisy |

### Double-review process

1. First teacher labels the sample independently
2. Second teacher labels the same sample independently
3. If labels differ by >1 harakat or confidence is "Unsure", a third senior teacher adjudicates
4. Inter-rater reliability (Cohen's kappa) must be ≥ 0.8 before sample enters the labelled set

### Dataset size estimate

| Set | Samples | Reciters | Cost estimate (labeling) |
|-----|---------|----------|--------------------------|
| Training | 2,000 | 10 | $2,000-$4,000 |
| Validation | 500 | 5 (held out) | $500-$1,000 |
| Test | 500 | 5 (held out) | $500-$1,000 |
| **Total** | **3,000** | **20** | **$3,000-$6,000** |

---

## 5. Validation Metrics

| Metric | Target | Meaning |
|--------|--------|---------|
| Precision | ≥ 90% | When we say madd is wrong, we are correct |
| Recall | ≥ 70% | We catch at least 70% of actual madd errors |
| False-positive rate | ≤ 10% | We don't falsely flag correct recitation |
| False-negative rate | ≤ 30% | We don't miss too many real errors |
| Per-rule reliability | Reported separately | Not averaged into a single number |
| Per-accent performance | Reported separately | If Gulf performance differs from Egyptian, that is visible |

### Confidence threshold

| Confidence | Display feedback? |
|------------|------------------|
| ≥ 90% | Show with standard wording |
| 70-89% | Show with reduced confidence wording: "may be" |
| < 70% | Do not show |

### Go/no-go criteria

| Criterion | Pass | Fail |
|-----------|------|------|
| Precision ≥ 90% on test set | ✅ Go | ❌ No-go |
| False-positive rate ≤ 10% | ✅ Go | ❌ No-go |
| Inter-rater reliability ≥ 0.8 | ✅ Go | ❌ No-go — labels are unreliable |
| Cost within budget | ✅ Go | ❌ No-go — reassess scope |
| Per-accent variation < 15% | ✅ Go | ❌ No-go — biased model |

---

## 6. Product Wording Policy

### Never say
| ❌ Incorrect | Why |
|-------------|-----|
| "Your tajweed is correct." | Falsely implies complete coverage |
| "Your tajweed is wrong." | Overly absolute, may be incorrect |
| "You made a tajweed mistake." | Falsely claims authority |
| "Your madd is perfect." | No system can certify perfection |

### Preferred wording
| ✅ Correct | Context |
|-----------|---------|
| "The system did not detect a supported issue in this attempt." | No issue found |
| "The madd duration in this word may be shorter than expected." | Duration outside expected range |
| "This system currently checks: madd duration. It does not check: ghunnah, qalqalah, idgham, ikhfa, iqlab, or makharij." | Feature disclaimer |
| "This is automated assistance, not a substitute for a qualified teacher." | Every feedback instance |
| "Please verify with your teacher." | Every feedback instance |

### Supported rules disclaimer
> *"The Tajweed Analysis feature is in research. It currently evaluates one rule: madd (elongation) duration. It does not evaluate ghunnah, qalqalah, idgham, ikhfa, iqlab, or makharij (articulation points). All feedback is automated assistance and must be verified with a qualified Quran teacher. Do not use this as a substitute for human instruction."*

---

## 7. Human Review Process

### Review board

| Role | Responsibility |
|------|---------------|
| Qualified tajweed teacher (×2) | Dataset labelling, validation |
| Senior tajweed teacher (×1) | Adjudication, launch approval |
| Technical lead | Model development, metric reporting |
| Product owner | Go/no-go decision |

### Review gates

| Gate | Who | What |
|------|-----|------|
| Dataset approval | Both teachers + senior teacher | Labels are correct and reliable |
| Prototype validation | Both teachers | System behaviour on test samples |
| User-facing text | Product owner + senior teacher | Wording is not misleading |
| Launch approval | Senior teacher + product owner | Go/no-go based on metrics |
| Post-launch review (30 days) | All | Real-world performance review |

---

## 8. Pilot Plan

### Phase A: Technical feasibility (4-6 weeks)

| Task | Output |
|------|--------|
| Forced alignment test on 50 Quranic samples | Alignment accuracy report |
| Madd duration extraction script | Timing extraction accuracy ±0.1s |
| Rule-based classifier prototype | Precision/recall on 100 labelled samples |
| Confidence threshold estimation | Initial threshold proposal |
| **Deliverable** | **Technical feasibility report** |

### Phase B: Dataset (6-8 weeks, contingent on feasibility)

| Task | Output |
|------|--------|
| Recruite 10 reciters (5M, 5F) | Recording sessions scheduled |
| Collect 200 correct + 100 incorrect samples per reciter | 3,000 raw recordings |
| Teacher labelling (double-review) | 3,000 labelled samples |
| Inter-rater reliability analysis | Cohen's kappa report |
| **Deliverable** | **Labelled dataset** |

### Phase C: Model & validation (4-6 weeks)

| Task | Output |
|------|--------|
| Train rule-based classifier on labelled data | Trained classifier |
| Evaluate on held-out test set | Precision/recall/FP/FN per rule |
| Per-accent performance analysis | Bias report |
| Confidence threshold tuning | Final thresholds |
| **Deliverable** | **Validation report** |

### Phase D: Product integration (2-3 weeks)

| Task | Output |
|------|--------|
| API route for tajweed analysis | `/api/tajweed/check-madd` |
| UI component for feedback | Tajweed feedback display |
| Wording review and approval | Approved message templates |
| Feature flag (default off) | Feature gate |
| **Deliverable** | **Production-ready pilot feature** |

---

## 9. Cost Estimate

| Item | Amount |
|------|--------|
| Reciter compensation (20 reciters × $100) | $2,000 |
| Teacher labelling (3,000 samples × $1.50) | $4,500 |
| Senior teacher review (40 hours × $50) | $2,000 |
| Technical development (estimate) | Existing team |
| Cloud compute for alignment | $500 |
| **Total estimated** | **$9,000** |

---

## 10. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Forced alignment performs poorly on Quranic Arabic | Medium | High | Test with 50 samples in Phase A before committing |
| Teacher inter-rater reliability < 0.8 | Medium | High | Use detailed labelling guidelines; trial label 50 samples first |
| False-positive rate > 10% | Medium | Medium | Conservative confidence thresholds; user-facing wording that acknowledges uncertainty |
| Dataset too small for per-accent analysis | High | Medium | Collect minimum 200 samples per accent group; report per-accent anyway |
| Users misinterpret "no issue detected" as "perfect tajweed" | High | High | Wording policy enforced; teacher verification prompt on every display |
| Perceived need to cover all rules before launch | Medium | Medium | Clearly document what is and is not supported; resist scope creep |
| Cost overrun on labelling | Medium | Low | Fixed-price per sample; stop at budget limit |

---

## 11. Go/No-Go Recommendation

**Proceed to Phase A (technical feasibility) only.** After Phase A deliverable, review and decide on Phase B.

| Phase | Decision point | Who decides | Recommended |
|-------|---------------|-------------|-------------|
| A — Feasibility | Alignment accuracy ≥ 80%? | Technical lead | Proceed |
| B — Dataset | Samples collected? | PM | Proceed if within budget |
| C — Validation | Precision ≥ 90%, FP ≤ 10%? | Tech lead + teachers | Proceed |
| D — Integration | Wording approved? | Senior teacher + product | Proceed |
| Launch | All criteria met? | Product owner | Conditional on all pass |

**Do not skip phases.** Do not launch without Phase C validation.

---

## 12. What We Are NOT Doing

- ❌ A single "tajweed score" — misleading and unvalidated
- ❌ Claims of detecting all tajweed rules — impossible without extensive per-rule research
- ❌ An LLM judging tajweed — not designed for phonetic precision
- ❌ Real-time feedback — adds latency without proven benefit
- ❌ Makharij detection — requires articulatory phonetics, beyond current scope
- ❌ Certifying anyone's recitation as "correct" — only a qualified human teacher can do that

---

## Summary

This programme evaluates one measurable tajweed rule (madd duration) before considering expansion. Every component includes validation, human review, and cautious user-facing language. The design explicitly avoids overclaiming, and the recommended path starts with a small, cheap feasibility test before committing to full dataset collection.
