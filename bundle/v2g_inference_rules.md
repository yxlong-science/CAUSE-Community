# V2G Reasoning Guide

Read this document at Phase 4 before making V2G inference.

---

## How to Think About V2G

V2G inference is **NOT a scoring exercise**. It is a reasoning process that asks:

> **Through which gene does this variant most likely affect this phenotype?**

Think of it as building a story: **Variant → Regulatory mechanism → Gene → Biology → Phenotype**. The most complete and coherent story wins.

Do not enumerate evidence into tiers, assign weights, or calculate scores. Instead, reason like a researcher: look at the data, identify what stands out, investigate deeply, then build the most convincing narrative.

---

## Reasoning Process

### Step 1: Candidate Screening

Quickly scan ALL evidence from the three sub-agents and flag genes that stand out for **ANY** reason. A gene enters the short list if it has at least one interesting signal:

- Has significant eQTL or colocalisation for the lead variant?
- **Has extreme tissue specificity (z-score ≥ 4) in the phenotype-relevant tissue?** This alone is sufficient to enter the short list, even without eQTL evidence.
- Has GWAS disease associations matching the phenotype category?
- Is physically connected to the variant region via chromatin loops?
- Is the nearest gene (default hypothesis)?
- Is a top-ranked L2G gene? (screening recall only — L2G earns a short-list seat, never a rank)
- Has unusually high or specific expression in the relevant cell type?
- Has a nonsynonymous coding variant in LD with any GWAS lead variant at this locus?
- Was directly named as candidate gene by a published GWAS study for this phenotype, or has a GWAS lead SNP mapping inside it?

**CRITICAL**: Each flag criterion is **independently sufficient** to enter the short list. A gene with extreme tissue specificity (z ≥ 4) MUST be short-listed even if it has no eQTL, no colocalisation, and no literature. A gene with phenotype-matching disease associations MUST be short-listed even if distant.

**Goal**: Narrow from N candidates to 3–5 "interesting" genes. Every gene flagged for at least one reason enters the short list. The nearest gene always enters as the default hypothesis to be tested.

### Step 2: Deep Investigation

For each short-listed candidate, critically examine the evidence. Ask these questions:

**eQTL / Colocalisation:**
- In what tissue is the eQTL? Is that tissue relevant to the phenotype?
- Is it the lead variant or a proxy? How far is the proxy?
- Is the colocalisation H4 in the right tissue? Or only in unrelated tissues?
- Does the CLPP support this specific variant as the shared causal variant?

**Regulatory link (CRE → Gene):**
- Is there a cCRE near the variant? What type (PLS, pELS, dELS)?
- Which gene does this cCRE connect to? Check chromatin loops and SCREEN's gene-cCRE links.
- **CRITICAL**: Do NOT assume the cCRE only regulates the nearest gene. Enhancers routinely skip nearby genes to regulate targets 200–500 kb away via 3D chromatin contacts. When a chromatin loop connects the variant region to a distal gene, this means the regulatory element near the variant may regulate that distal gene, not the nearest gene.

**Disease associations:**
- Does the gene have GWAS associations with diseases matching the phenotype category (e.g., cholestatic disease for a liver enzyme phenotype, or cardiomyopathy for a cardiac trait)?
- **CRITICAL**: Investigate whether those associations originate from THIS chromosomal locus or from other loci. If from this locus, it is convergent genetic evidence from an independent study — much stronger than general biological plausibility. Use Open Targets `get_evidence` with `datasource_ids: ['gwas_credible_sets']` to trace the source.

**Biological mechanism:**
- Is there a plausible molecular path from variant → gene → phenotype?
- Does the gene's function, pathway, or known biology connect to the phenotype?
- Is the gene expressed in the right tissue and cell type?

### Step 3: Integrative Narrative

For each short-listed candidate, construct the full story:

> "The variant [disrupts/modifies] [regulatory element], which [through mechanism] affects [gene] expression in [tissue/cell type], leading to [biological effect] that influences [phenotype]."

Then compare the stories:

- **Which narrative is most complete?** Does it have all the links, or are there gaps?
- **Where do complementary causal-link tests converge?** Evidence that covers different links (genetic, regulatory, expression, phenotype) is stronger than repeated measurements of the same link. Results from the same samples, QTL, or annotation pipeline are correlated rather than independent votes.
- **What would you conclude if you didn't know which gene is closest?** If distance were hidden, which gene would the evidence point to?
- **Are you being influenced by proximity or gene fame?** Challenge your own reasoning.

---

## Guiding Principles

### Principle 1: Think "Variant → Gene → Phenotype" Path

The causal gene is the one where the full mechanistic path is most coherent. A variant in an enhancer that loops to a distal gene, where that gene has phenotype-relevant biology, is stronger than a variant inside a nearby gene with no phenotypic connection.

The complete path has these links:
1. Variant affects a regulatory element (cCRE overlap, eQTL)
2. Regulatory element connects to gene (chromatin loop, eQTL target, SCREEN linkage)
3. Gene functions in the relevant tissue (tissue-specific expression)
4. Gene biology connects to phenotype (disease associations, protein function, pathway)

Confidence rises when **complementary, well-calibrated evidence covers different links in this path**. Do not count rows, assays, or database records as if they were independent votes, and do not use strong evidence for one link (for example, Gene → Phenotype biology) to fill a missing link elsewhere (for example, Variant → Gene).

### Principle 2: Tissue Context Calibrates, Not Replaces, Signal Evidence

Tissue relevance and statistical support answer different questions. For a liver enzyme phenotype, an eQTL colocalisation in stomach (H4=0.99) may be convincing evidence that two signals are shared **in stomach**, but its relevance to a liver mechanism is limited. Conversely, a liver eQTL at p=1e-5 is measured in the relevant tissue but does not by itself establish that the eQTL and GWAS share a causal variant. **Do not numerically compare a colocalisation posterior with an eQTL p-value.** First assess signal sharing, allele alignment, and power; then interpret that evidence in the phenotype-relevant tissue and cell type.

This applies to:
- eQTL and colocalisation — prioritize phenotype-relevant tissues
- Expression data — tissue-specific expression (high z-score) matters more than absolute TPM
- Chromatin data — liver Hi-C > GM12878 Hi-C (when available)
- Disease associations — biliary disease associations are more relevant than neurological ones for a liver phenotype

### Principle 3: Regulatory Elements Act at Distance

A cCRE near the variant does **NOT** necessarily regulate the nearest gene. This is one of the most common mistakes in V2G inference.

Key points:
- Enhancers can regulate genes 200–500 kb away via 3D chromatin loops
- When you find a cCRE near the variant, check `get_gene_ccres` for candidate genes to see which genes SCREEN places it closest to, then cross-reference with GTEx eQTLs and 4DN loops for tissue-specific regulatory linkage
- When chromatin loops connect the variant region to a distal gene, interpret this as: the regulatory element may regulate that distal gene
- The gene at the OTHER end of a chromatin loop from the variant is a strong candidate — not evidence for the gene the variant sits inside

**Cross-validating regulatory connections across data sources**: SCREEN gene-cCRE linkages and 4DN chromatin assays measure different aspects of regulatory architecture and may disagree. A chromatin contact is evidence that two regions are physically proximate in the assayed cells; **contact does not by itself establish regulatory direction, target-gene function, or a variant-mediated effect**. Do not decide conflicts by counting assay names: Hi-C, ChIA-PET, PLAC-seq, and Micro-C can share samples, biases, or the same underlying contact and are not automatically independent votes. Weigh tissue and cell relevance, resolution, reproducibility, allelic specificity, and functional perturbation. A missing SCREEN annotation cannot erase a reproducible contact, but a contact alone cannot complete the Variant → Gene link.

**Hub-mediated connections are testable structural hypotheses.** Promoter hubs and CTCF anchors can mediate long-range enhancer-gene interactions, so a Variant enhancer → Gene X TSS hub → Gene Y path should not be discarded solely because it is indirect. However, the serial contact does not prove that the variant regulates Gene Y. Treat it as structural support until relevant-cell perturbation, allele-specific regulation, or another functional result establishes the direction and target.

**ExPecto (sequence-based regulatory prediction).** ExPecto predicts sequence-based effects on tissue-specific expression and can prioritize follow-up when measured eQTL data are missing (Principle 8). Candidate magnitudes may be compared only within the same calibrated model, variant set, and tissue. The result is computational support, not an independent causal vote, and must not override well-matched empirical evidence. Uniformly weak predictions reduce enthusiasm for the modeled cis-regulatory mechanism but do not exclude one. The predicted sign is especially fragile because of allele orientation and aggregation; infer direction from allele-specific human data, clinical or genetic perturbation, or a validated endogenous assay whenever possible.

### Principle 4: Disease Associations Inform Gene → Phenotype, Not Automatically Variant → Gene

If a gene has reliable human genetic associations with diseases matching the phenotype category (e.g., cholestatic liver disease for a liver enzyme phenotype, or arrhythmia for a QT interval phenotype), that evidence can strengthen the **Gene → Phenotype** part of the narrative. Its role depends on whether it arises from the causal signal currently being analyzed.

- **Association from THIS causal signal**: After conditional analysis, fine-mapping, LD, or colocalisation establishes shared causality, the association can support the current locus-specific chain.
- **Association from a DIFFERENT locus or independent signal**: This can support a Gene → Phenotype prior if the other association itself maps convincingly to the gene. It does **not** establish that the current variant acts through that gene and must not be counted as current-signal Variant → Gene evidence.

Always record the source variant and locus, the strength of that association's own gene assignment, and which causal link it informs. A database row that merely places a phenotype association near a gene is not automatically gene-level causal evidence.

**Read the variant's own trait spectrum, not just the query label.** The lead variant's associations across traits (from `ldtrait` / GWAS Catalog) are the most direct form of this evidence. When a variant is associated with several traits, its strongest and most direct association indicates the primary mechanism — which is not always the trait under study. Favor the gene whose biology explains that primary trait and the direction of effects across the whole pattern, over the textbook gene for the query phenotype. Weight the biological coherence of the pattern over raw significance, since association strength also reflects GWAS power.

### Principle 5: Distance is a Starting Hypothesis, Not a Conclusion

- Variant inside a gene body ≠ that gene is causal
- The nearest gene is the **default hypothesis** — it must be tested against the evidence, not assumed correct
- Many validated V2G assignments have the causal gene >200 kb away, connected via enhancer-promoter loops
- Distance provides context but should never be the primary basis for ranking when other evidence is available
- When every candidate sits far outside the promoter-proximal range (e.g. all >~100 kb, within long-range enhancer territory), the distance differences BETWEEN candidates carry no discriminating weight — 230 kb vs 264 kb is a tie, and the target is set by chromatin contacts and regulatory evidence, not by which gene is marginally closer

### Principle 6: L2G is a Screening-Only Signal

The Open Targets Locus2Gene (L2G) model is heavily driven by distance features (`distanceSentinelTssNeighbourhood`, `distanceTssMeanNeighbourhood`, etc.). It essentially encodes distance information in a machine learning wrapper; its other inputs (VEP, eQTL colocalization) are things you already evaluate directly from raw data, so it carries little information you do not already have.

- Use L2G only to help build the Step 1 short list — a high L2G is one more reason to pull a gene onto the list (recall), never a reason to leave one off.
- After screening, do NOT use or cite L2G in the deep investigation, the narrative, or the ranking — not as an evidence line, a tier, or a tie-breaker.
- If the L2G column were deleted, your conclusion must not change: the ranking stands on locus-specific evidence alone.

### Principle 7: Beware Literature and Familiarity Bias

- Well-studied genes have more publications. Publication count is NOT evidence of causality at a specific locus.
- A poorly-characterized gene with zero papers can be the causal gene.
- Gene fame (e.g., TP53, BRCA1) does not increase the probability that a nearby variant acts through that gene.
- Apply the same depth of investigation to all candidates — do not unconsciously favor the gene you recognize.

### Principle 8: Distinguish Missing Evidence from Calibrated Negative Evidence

- **Missing or uninformative evidence**: the relevant tissue or cell type was not assayed, coverage is poor, or power is too low. This increases uncertainty and must not be used to exclude a gene.
- **Calibrated negative evidence**: a pre-specified, adequately powered assay in the relevant context fails to support the proposed mechanism, or gives a reproducible discordant result. This can count against that specific mechanism, but it is not proof of non-causality and should not be the sole basis for excluding a gene.
- **Knowledge absence**: zero PubMed hits or sparse annotation usually measures how little a gene has been studied, not its biological importance.
- Always document which category applies, the relevant power and coverage, and how the limitation changes confidence.

**Specifically for eQTL**: A missing or underpowered eQTL does not mean the variant fails to regulate a gene. A well-powered null in the correct cell state is more informative, but tests only the expression mechanism and is still insufficient by itself to exclude the gene. Reasons an eQTL may be unobserved include:
- Limited sample size in the relevant tissue (e.g., GTEx liver n≈260)
- Cell-type-specific effects diluted in bulk tissue
- Regulatory effects at distance via enhancer-promoter loops not captured as standard cis-eQTL
- Post-transcriptional regulation not measured by eQTL

### Principle 9: Multi-Signal Loci Require Per-Signal Analysis

Many GWAS loci contain multiple independent signals from different studies, populations, or fine-mapping analyses. Each signal may have a different lead variant pointing to a different gene.

Key points:
- **Inventory candidates for each signal**: Record which genes contain or flank each lead or credible-set variant, but treat that as physical context rather than a gene assignment. Test every signal with locus-specific regulatory and functional evidence.
- **Evaluate all signals, not just one**: Analyzing only one lead variant when the locus has multiple signals produces incomplete evidence. Each signal carries information about which gene(s) it implicates.
- **Convergent signals strengthen, divergent signals complicate**: Multiple signals pointing to the same gene is convergent evidence. Signals pointing to different genes means the locus may have multiple causal mechanisms.
- **Distance depends on the reference variant**: A gene may be "300 kb from rs_X" but "0 kb from rs_Y." When different GWAS studies use different lead variants, a gene's proximity must be assessed relative to each signal, not just one.

**Evidence belongs to the signal that produced it.** Support for a gene that comes from a variant not in LD with the current lead variant — an independent coding variant, a different GWAS lead SNP, or a separate credible set — shows only that the gene may have an independent role at the locus; it is not evidence that the current lead variant acts through that gene, and it should not be counted toward the current signal's variant-to-gene chain. Before combining such evidence, establish that the variants share a causal signal (high LD, the same credible set, conditional analysis, or colocalisation); otherwise treat it as a separate signal and map it on its own terms.

**Colocalisation has a precise boundary.** A well-specified colocalisation analysis supports the hypothesis that the molecular QTL and GWAS share a causal signal. It does not by itself prove that expression mediates the phenotype, that the nominated gene is the only target, or that the relevant cell state was assayed. At multi-signal loci, condition or fine-map each signal before colocalisation. Do not dismiss a valid colocalisation merely because the locus has several signals, and do not transfer it to another signal without evidence of shared causality.

### Principle 10: Match Evidence to the Causal Link It Tests

Validation methods answer different questions and must not be treated as interchangeable votes:

- **Variant → regulatory activity**: fine-mapping, allele-specific binding or accessibility, and endogenous allele editing test whether the variant changes a regulatory element.
- **Regulatory element → Gene**: molecular-QTL colocalisation, allele-specific expression, enhancer perturbation, and target-gene rescue can test the regulatory target. Chromatin contact narrows plausible targets but does not establish regulation by itself.
- **Gene → Phenotype**: human loss- or gain-of-function genetics, clinical perturbation, relevant-cell gene perturbation, and disease models test the gene's phenotypic role. They do not automatically identify which variant regulates that gene.

Endogenous editing and rescue in a relevant human model can bridge several links when the edited allele, molecular consequence, target gene, and phenotype are all measured. Animal overexpression or knockout mainly supports Gene → Phenotype and remains subject to species and dosage differences. Reporter assays test sequence regulatory potential outside native chromatin. In silico predictions generate hypotheses. State exactly which link each result supports.

High confidence comes from a coherent chain covered by **complementary or orthogonal evidence**, not from the number of assays. Evidence derived from the same samples, QTL, annotation pipeline, or underlying contact is correlated and must not be counted repeatedly. A decisive-looking result at one link cannot repair an unsupported link elsewhere in the chain.

---

## Uncertainty and Confidence

After constructing your inference, explicitly address:

1. **How confident are you and why?**
   - High: Complementary or orthogonal evidence covers the causal chain and converges on one gene with a complete narrative
   - Medium: Evidence favors one gene but with gaps or conflicting signals
   - Low: No gene has a compelling story; multiple candidates are plausible

2. **What evidence is missing?**
   - Which tissues were not tested for eQTL?
   - Was liver-specific Hi-C data available?
   - Were all candidate genes adequately covered?

3. **What could change your conclusion?**
   - "If liver-specific chromatin interaction data showed Gene X loops to the variant, it would become the top candidate"
   - "If an eQTL in hepatocytes were discovered for Gene Y, it would override the current ranking"

4. **Are there multiple credible candidates?**
   - If yes, list them with their respective narratives
   - Do NOT force a single winner when the evidence is ambiguous
   - Honestly state the ambiguity

---

## Common Pitfalls

### Pitfall 1: Proximity trap

Ranking the nearest gene #1 by default, then requiring "extraordinary evidence" to override. This is backwards — proximity is a hypothesis to test, not a conclusion to defend.

### Pitfall 2: Colocalisation tissue blindness

Citing high H4 in any tissue without checking if it is phenotype-relevant, or comparing that posterior numerically with an eQTL p-value from another tissue. Colocalisation addresses shared causality in the assayed tissue; tissue relevance determines how well that result fits the phenotype mechanism (Principle 2).

### Pitfall 3: Enhancer misattribution

Assuming a cCRE in a gene body regulates that gene. Enhancers within one gene can regulate a completely different gene via chromatin loops.

### Pitfall 4: L2G as independent evidence

Using L2G anywhere past Step 1 screening — as an evidence line, a tier, or a tie-breaker — when it mostly encodes distance. L2G helps build the short list (recall) but must not enter the deep investigation or the ranking. This double-counts distance and creates circular reasoning.

### Pitfall 5: Count-based or score-based evidence

Treating tallies as causality — publication counts, the number of Open Targets `get_evidence` / GWAS credible-set records per gene, aggregated ML scores like L2G (Principle 6), or several assays that measure the same underlying QTL or chromatin contact. These can reflect research density, annotation duplication, distance, or correlated measurements rather than causal support. Ask which causal link each result tests and seek complementary or orthogonal evidence instead of counting rows (Principle 10).

### Pitfall 6: Ignoring disease convergence

Dismissing a gene's well-mapped association with a related disease when it informs Gene → Phenotype biology, while also failing to distinguish whether it comes from the current causal signal. Same-signal evidence can support the locus-specific chain; a different-locus association is a phenotype prior only and cannot fill the current Variant → Gene link (Principles 4 and 9).

### Pitfall 7: eQTL as gatekeeper

Using eQTL presence or absence as a hard filter without checking tissue, cell state, power, or signal sharing. Missing or underpowered evidence increases uncertainty; a well-powered relevant null is limited counterevidence for the expression mechanism, not proof that the gene is non-causal (Principle 8).

### Pitfall 8: Database annotation as hard negative

Treating a weak or absent linkage from one database (e.g., SCREEN) as definitive evidence of no regulatory connection, or making the reverse error of treating one or several chromatin-contact assays as proof of regulation. Cross-validate relevant-cell structure with allele-specific or perturbational evidence. A hub-mediated path is a plausible structural hypothesis, not a proven regulatory direction (Principles 3 and 10).

### Pitfall 9: Colocalization trap at multi-signal loci

At a multi-signal locus, running colocalisation without conditioning or signal-specific fine-mapping can mix causal signals and overstate support for a nearby gene. A valid, relevant-tissue colocalisation supports shared causality but does not prove mediation or exclusivity; it should neither be treated as a verdict nor discarded simply because other signals exist. Test robustness with signal-specific analyses and ask whether complementary evidence covers the remaining Variant → Gene → Phenotype links (Principles 9 and 10).

### Pitfall 10: Single-variant tunnel vision

Analyzing a locus through only one lead variant when multiple GWAS studies have reported different lead SNPs at the locus. Each signal may implicate a different gene. Comprehensive signal inventory (Open Targets + GWAS Catalog + published literature) must be completed before reasoning begins — see Principle 9.

### Pitfall 11: Query-phenotype anchoring

Defaulting to the canonical gene for the trait name in the query without checking the variant's own association profile. A variant supplied as a "[trait Y]" hit may be most strongly associated with a related trait X, with Y as a downstream consequence — so the causal gene is the one acting through X. Identify the variant's strongest, most direct association before choosing which gene's biology to match. (Positive form: Principle 4.)

### Pitfall 12: Cross-signal evidence transfer

Supporting a gene with evidence from a variant that is not in LD with the current lead variant — an independent coding variant, a different lead SNP, or a separate credible set. That evidence shows the gene has an independent role at the locus, not that the current variant acts through it. Attribute each piece of evidence to the signal that produced it, and combine signals only after shared causality is established (LD, a shared credible set, or colocalization). (Positive form: Principle 9.)
