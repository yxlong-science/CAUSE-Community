# V2G Inference Examples

Classic reasoning patterns from landmark GWAS studies demonstrating how to apply the V2G Reasoning Guide. Each example uses real published data and walks through the Screen → Deep Dive → Narrative process.

Read alongside `v2g_inference_rules.md`.

---

## Pattern 1: Enhancer-to-Distal-Gene — 8q24 / MYC in Colorectal Cancer

**Scenario**: Variant lies in a "gene desert" with no nearby protein-coding genes, but a chromatin loop connects it to a distant oncogene.

```
Locus: chr8q24 | Phenotype: Colorectal cancer risk | Lead: rs6983267

Gene     Distance     eQTL           Chromatin Loop     Biology
FAM84B   ~800 kb      No             No                 No cancer link
PVT1     ~60 kb       Possible       Weak               lncRNA, unclear role
MYC      ~335 kb      No standard    YES (confirmed)    Proto-oncogene, Wnt target
```

**Screening**: The variant sits in a gene desert — no protein-coding gene within hundreds of kilobases. MYC (~335 kb away) is the nearest well-characterized gene. PVT1, a lncRNA, is closer but has unclear function. There is no obvious "nearest gene" to serve as default hypothesis.

**Deep dive on PVT1**: Closer to the variant, but functional connection to colorectal cancer risk is weak. Some evidence of expression association, but no validated mechanistic path to cancer risk at this locus.

**Deep dive on MYC**: Despite being ~335 kb away, multiple lines of evidence converge:
1. **Chromatin loop**: Chromosome conformation capture (3C) confirmed physical interaction between the rs6983267 region and the MYC promoter (Pomerantz et al., *Nat Genet* 2009; Tuupanen et al., *MCB* 2009)
2. **Allele-specific enhancer**: The risk G allele preferentially binds the β-catenin/TCF4 (TCF7L2) complex — a key effector of Wnt signaling, the pathway most frequently dysregulated in colorectal cancer (Tuupanen et al., *MCB* 2009)
3. **Allele-specific MYC expression**: The risk allele enhances transcription of the linked MYC allele in *cis* (Tuupanen et al., *MCB* 2009)
4. **Tissue-specific looping**: The chromatin interactions are tissue-specific, showing different patterns across colon, prostate, and breast cancer cell lines, consistent with the tissue-specific cancer associations at 8q24 (Wright et al., *PNAS* 2010)
5. **In vivo enhancer**: BAC enhancer-trapping in mice confirmed the variant lies within a genuine enhancer whose activity mirrors MYC expression pattern (Wasserman et al., *Genome Res* 2010)

**Narrative**: "rs6983267 lies within a Wnt-responsive enhancer element in a gene desert at 8q24. The risk G allele strengthens TCF7L2/β-catenin binding, increasing enhancer activity. This enhancer physically loops ~335 kb to the MYC promoter, upregulating MYC expression in *cis*. MYC is the master proliferation driver in the Wnt pathway — the pathway most frequently activated in colorectal tumorigenesis." Complete path: Variant → Wnt-responsive enhancer → Chromatin loop → MYC → Proliferation → Cancer.

**Inference**: MYC — **HIGH confidence**

Despite a 335 kb distance and a gene desert with no nearby coding genes, the chromatin loop, allele-specific transcription factor binding, and direct *cis*-regulatory effect on MYC expression form a complete and validated causal narrative.

**Pattern takeaway**: At this gene-desert locus, the long-range contact is persuasive because it is joined by allele-specific enhancer activity and a direct *cis*-expression effect on MYC. A contact alone would identify a structural candidate, not prove regulation. When no nearby gene explains the signal, broaden the search to distal targets and ask which one completes the locus-specific Variant → Gene → Phenotype chain.

**Key references**:
- Pomerantz MM et al. The 8q24 cancer risk variant rs6983267 shows long-range interaction with MYC in colorectal cancer. *Nat Genet* 41:882–884 (2009)
- Tuupanen S et al. Upregulation of c-MYC in *cis* through a large chromatin loop linked to a cancer risk-associated SNP in colorectal cancer cells. *Mol Cell Biol* 29:5572–5583 (2009)
- Wright JB et al. 8q24 prostate, breast, and colon cancer risk loci show tissue-specific long-range interaction with MYC. *PNAS* 107:9742–9746 (2010)

---

## Pattern 2: Tissue-Relevant eQTL — SORT1 at 1p13 for LDL Cholesterol

**Scenario**: A noncoding variant creates a transcription factor binding site that drives liver-specific gene expression changes. Functional studies in mice support the gene's downstream role in lipid biology.

```
Locus: chr1p13.3 | Phenotype: LDL cholesterol / MI risk | Lead: rs12740374

Gene      Position         Liver eQTL       Liver Expression    LDL Biology
CELSR2    Flanking SNP     Yes (secondary)  Moderate            No direct link
PSRC1     Flanking SNP     Yes (secondary)  Moderate            No direct link
SORT1     ~10 kb           YES (primary)    High                Lipoprotein trafficking
SARS      ~100 kb          No               Low (liver)         tRNA synthetase
```

**Screening**: The variant rs12740374 sits in a 6.1 kb intergenic region between CELSR2 and PSRC1 stop codons. It is a liver eQTL for three genes — CELSR2, PSRC1, and SORT1. All three enter the short list. SORT1 has the most relevant biology (lipoprotein trafficking).

**Deep dive on CELSR2/PSRC1**: These genes flank the variant and show eQTL effects. However, neither has a known biological connection to LDL cholesterol metabolism. Their eQTL signals may reflect co-regulation within the same chromatin domain rather than a causal role. No functional validation links them to lipid phenotypes.

**Deep dive on SORT1**: The rs12740374 minor allele (T) creates a *de novo* C/EBP (CCAAT/enhancer binding protein) transcription factor binding site:
1. **Mechanism**: The T allele generates a functional C/EBPα binding site that does not exist with the major G allele. C/EBPα is a master regulator of liver gene expression (Musunuru et al., *Nature* 2010)
2. **Liver-specific eQTL**: The variant drives SORT1 expression specifically in liver — the phenotype-relevant tissue for LDL metabolism (Musunuru et al., *Nature* 2010)
3. **Mouse validation**: Sort1 overexpression in mouse liver reduced plasma LDL-C and VLDL. Sort1 knockdown increased them. This directly demonstrates SORT1's role in hepatic lipoprotein export (Musunuru et al., *Nature* 2010; Kjolby et al., *Cell Metab* 2010)
4. **Effect size**: Minor allele carriers have ~40% lower myocardial infarction risk — comparable in magnitude to common variants in LDLR and PCSK9

**Narrative**: "rs12740374 creates a C/EBPα binding site in liver, driving increased SORT1 expression. SORT1 (sortilin) is a sorting receptor in hepatocytes that regulates VLDL particle secretion into plasma. Higher SORT1 expression reduces hepatic VLDL export, lowering circulating LDL cholesterol and myocardial infarction risk." Complete path: Variant → C/EBP binding site → Liver eQTL → SORT1 → VLDL secretion → LDL-C.

**Inference**: SORT1 — **HIGH confidence**

Although the variant is equidistant from CELSR2 and PSRC1, the tissue-relevant eQTL mechanism (liver-specific C/EBP binding), the direct biological role in lipoprotein trafficking, and mouse functional validation converge on SORT1 as the causal gene.

**Pattern takeaway**: Here, the liver-specific molecular mechanism identifies the relevant target among several co-regulated genes, while mouse overexpression and knockdown support the downstream SORT1 → lipoprotein phenotype link. The animal experiments do not by themselves prove that the human variant regulates SORT1; high confidence comes from their agreement with the human allele-created binding site and liver eQTL.

**Key references**:
- Musunuru K et al. From noncoding variant to phenotype via SORT1 at the 1p13 cholesterol locus. *Nature* 466:714–719 (2010)
- Kjolby M et al. Sort1, encoded by the cardiovascular risk locus 1p13.3, is a regulator of hepatic lipoprotein export. *Cell Metab* 12:213–223 (2010)

---

## Pattern 3: Multi-Evidence Convergence — TCF7L2 at 10q25 for Type 2 Diabetes

**Scenario**: The strongest GWAS signal for T2D, where complementary genetic, epigenomic, expression, and biological evidence covers successive links in the same mechanistic chain.

```
Locus: chr10q25.2 | Phenotype: Type 2 diabetes | Lead: rs7903146

Gene       Distance    Islet Chromatin    Expression         Biology
TCF7L2     0 kb *      Open (FAIRE+)      Master regulator   Wnt/β-cell function
VTI1A      ~200 kb     No signal          Low (islet)        Vesicle trafficking
```

**Screening**: rs7903146 is located in intron 3 of TCF7L2 — the variant is inside the gene. TCF7L2 is the default and essentially the only strong candidate, as VTI1A is distant and has no islet-specific evidence. But the key question is: does the evidence inside TCF7L2 actually support a causal mechanism, or is proximity misleading?

**Deep dive on TCF7L2**: Every evidence type points to TCF7L2 with mechanistic coherence:
1. **Islet-specific open chromatin**: rs7903146 resides within an islet-selective open chromatin site (FAIRE-seq positive), indicating it is in an active regulatory element in the disease-relevant tissue (Gaulton et al., *Nat Genet* 2010)
2. **Allele-specific enhancer**: The T (risk) allele shows higher enhancer activity than the C allele across multiple islet and beta-cell reporter assays. Approximately 30% of tested sequences in the 92 kb association interval have cis-regulatory activity (Savic et al., *EJHG* 2014)
3. **Expression effect**: The T/T genotype is associated with higher TCF7L2 expression in human pancreatic islets (Savic et al., *EJHG* 2014)
4. **Islet function**: T/T carriers show reduced basal and glucose-stimulated insulin secretion, reduced islet density, and altered islet morphology — the direct cellular phenotypes of T2D (Locke et al., *Diabetologia* 2012)
5. **Biological role**: TCF7L2 is a transcription factor in the Wnt signaling pathway and a master regulator of insulin production and processing. TCF7L2 knockdown in islets impairs insulin gene expression and secretion (Zhou et al., *Cell Metab* 2014)
6. **Genetic effect size**: OR ≈ 1.4 per allele — the largest effect of any common T2D variant (Grant et al., *Nat Genet* 2006)

**Narrative**: "rs7903146 lies within an islet-specific enhancer in TCF7L2 intron 3. The T risk allele increases enhancer activity, elevating TCF7L2 expression in beta cells. TCF7L2 is a Wnt pathway transcription factor that directly regulates insulin gene transcription. Dysregulated TCF7L2 expression impairs insulin secretion and islet architecture, driving T2D risk." Complete path: Variant → Islet enhancer → TCF7L2 expression → Wnt/insulin regulation → Beta-cell dysfunction → T2D.

**Inference**: TCF7L2 — **HIGH confidence**

This is a strong example of mechanistic convergence: islet-specific chromatin, allele-specific enhancer activity, gene expression, cellular phenotype, and molecular biology cover complementary parts of the TCF7L2 chain. These results should not be counted as five independent votes, but their coherent direction in the relevant tissue supports high confidence.

**Pattern takeaway**: A variant lying inside a gene is only the starting hypothesis. In this case, complementary evidence in islets supports regulatory activity, target-gene expression, and a matching cellular phenotype, so the chain rather than proximity justifies high confidence. Correlated assays should not be double-counted, and a missing critical link would still limit the conclusion.

**Key references**:
- Grant SF et al. Variant of transcription factor 7-like 2 (TCF7L2) gene confers risk of type 2 diabetes. *Nat Genet* 38:320–323 (2006)
- Gaulton KJ et al. A map of open chromatin in human pancreatic islets. *Nat Genet* 42:255–259 (2010)
- Locke JM et al. TCF7L2 rs7903146 impairs islet function and morphology in non-diabetic individuals. *Diabetologia* 55:2677–2681 (2012)
- Savic D et al. Redundant enhancers and causal variants in the TCF7L2 gene. *Eur J Hum Genet* 22:24–30 (2014)
- Zhou Y et al. TCF7L2 is a master regulator of insulin production and processing. *Cell Metab* 20:767–778 (2014)

---

## Pattern 4: Ambiguous Locus — 9p21.3 for Coronary Artery Disease

**Scenario**: The most replicated CAD GWAS signal in history, yet after nearly two decades of research, the causal gene and mechanism remain debated. Multiple competing hypotheses coexist.

```
Locus: chr9p21.3 | Phenotype: Coronary artery disease | Lead: rs10811656, rs10757278

Gene         Distance    Expression           Mechanism Hypothesis
CDKN2B-AS1   0 kb *      Multiple isoforms    lncRNA regulation (ANRIL)
CDKN2A       Adjacent    Cell cycle control    Senescence / proliferation
CDKN2B       Adjacent    Cell cycle control    VSMC proliferation
IFNA21       ~200 kb     IFNγ signaling        Inflammatory pathway
```

**Screening**: The CAD-associated variants cluster in a 58 kb region within CDKN2B-AS1 (ANRIL), a long noncoding RNA. CDKN2A and CDKN2B, encoding cell cycle regulators (p16^INK4a, p14^ARF, p15^INK4b), are immediately adjacent. All three genes enter the short list. The risk region is remarkably enhancer-dense — six times the genome average (Harismendy et al., *Nature* 2011).

**Deep dive on CDKN2B-AS1 (ANRIL)**: Most risk SNPs physically reside within ANRIL. SNP associations explain 20% of ANRIL expression variance, compared to only 8% for CDKN2A and 5% for CDKN2B — suggesting ANRIL is the primary transcriptional target (Holdt et al., *PLoS Genet* 2010). ANRIL has both linear and circular RNA isoforms with potentially opposing effects on atherogenesis (Holdt et al., *Front Cardiovasc Med* 2018). However, ANRIL's exact molecular mechanism remains unclear.

**Deep dive on CDKN2A/CDKN2B**: These tumor suppressors regulate cell cycle arrest and senescence. They are biologically relevant to vascular smooth muscle cell (VSMC) proliferation, a key process in atherosclerotic plaque formation. But: the risk variants do not strongly affect CDKN2A/B expression relative to ANRIL, and mouse knockouts of the orthologous region show inconsistent results because the region is poorly conserved across species (Visel et al., *Nature* 2010).

**Deep dive on IFNγ/STAT1 pathway**: Risk alleles of rs10811656 and rs10757278 disrupt a STAT1 binding site within an enhancer. In non-risk cells, STAT1 binds and represses CDKN2B-AS1 via interferon-γ signaling; in risk cells, STAT1 cannot bind, derepressing ANRIL (Harismendy et al., *Nature* 2011). This is the most mechanistically detailed hypothesis, but it has not been conclusively validated in vivo.

**Recent development (2024)**: iPSC-derived VSMC studies show that 9p21.3 risk haplotypes drive VSMCs toward an osteochondrogenic (bone/cartilage-like) state — a disease-promoting phenotype — involving novel genes LIMCH1 and CRABP1, neither of which was previously implicated (Shah et al., *bioRxiv* 2024).

**Narrative comparison**:
- ANRIL story: "Risk variants alter ANRIL isoform expression via STAT1 binding disruption... then ANRIL regulates CDKN2B epigenetically... leading to..." The downstream path from ANRIL to atherosclerosis has multiple proposed but unvalidated mechanisms.
- CDKN2A/B story: "Risk variants affect cell cycle regulators that control VSMC proliferation..." But the expression evidence points more strongly to ANRIL than to CDKN2A/B.
- Osteochondrogenic story: "Risk variants drive VSMC transdifferentiation..." This is recent and uses the most physiologically relevant model, but involves unexpected genes (LIMCH1, CRABP1).

**Inference**: CDKN2B-AS1 (ANRIL) as primary candidate, with CDKN2A/B as secondary — **LOW confidence**

State explicitly:
- After ~18 years of research, no single gene has a complete, validated narrative
- The lncRNA ANRIL is the most likely primary target based on expression data, but the downstream mechanism is unclear
- The 9p21 region is poorly conserved across species, limiting animal model validation
- Recent iPSC studies suggest unexpected effector genes not previously considered
- The ranking could change with better vascular cell-type-specific chromatin and expression data

**Pattern takeaway**: When evidence is genuinely ambiguous, be honest. The most replicated GWAS signal in cardiovascular genetics still lacks a resolved causal mechanism. Forcing a single winner when multiple hypotheses have partial support is intellectually dishonest. Document competing models, state what is missing, and acknowledge that proximity to an interesting gene (CDKN2A/B) and existing knowledge about ANRIL do not constitute proof.

**Key references**:
- McPherson R et al. A common allele on chromosome 9 associated with coronary heart disease. *Science* 316:1488–1491 (2007)
- Holdt LM et al. ANRIL expression is associated with atherosclerosis risk at chromosome 9p21. *PLoS Genet* 6:e1001233 (2010)
- Harismendy O et al. 9p21 DNA variants associated with coronary artery disease impair interferon-γ signalling response. *Nature* 470:264–268 (2011)
- Holdt LM & Teupser D. Long noncoding RNA ANRIL: Lnc-ing genetic variation at the chromosome 9p21 locus to molecular mechanisms of atherosclerosis. *Front Cardiovasc Med* 5:145 (2018)
- Shah S et al. The 9p21.3 coronary artery disease risk locus drives vascular smooth muscle cells to an osteochondrogenic state. *bioRxiv* (2024)

---

## Pattern 5: Literature Trap — FTO / IRX3 / IRX5 for Obesity

**Scenario**: The gene literally named "Fat mass and Obesity-associated" (FTO) was universally assumed to be the causal gene at the strongest obesity GWAS locus. It took 7 years to discover the real target.

```
Locus: chr16q12.2 | Phenotype: BMI / Obesity | Lead: rs1421085 (FTO intron 1)

Gene    Distance     Expression (brain)    Expression (adipose)    Literature
FTO     0 kb *       No correlation        Ubiquitous              1,000+ papers (obesity)
IRX3    ~500 kb      YES (correlates)      Preadipocyte-specific   ~10 papers (2014)
IRX5    ~600 kb      Not tested            Preadipocyte-specific   ~5 papers (2014)
```

**Screening**: The variant rs1421085 sits in intron 1 of FTO. FTO is the overwhelming default hypothesis — it was literally named after this GWAS association (Frayling et al., *Science* 2007), and by 2014 over 1,000 papers had investigated FTO's m6A RNA demethylase function in obesity biology. However, two flags should prompt deeper investigation: (1) obesity-associated SNPs did not correlate with FTO expression in the human tissues tested; (2) IRX3, a homeobox gene ~500 kb away, shows expression correlated with obesity SNP genotype in human brain.

**Deep dive on FTO (the famous gene)**:
- FTO is an RNA demethylase (m6A modification) with extensive literature on its enzymatic role in adipogenesis, energy homeostasis, and obesity
- However, at **this specific locus**, the proposed FTO mechanism lacks support:
  - Obesity-associated SNP genotypes did not correlate with FTO mRNA levels in the human tissues tested (Smemo et al., *Nature* 2014). This is a lack of support for that expression mechanism in those datasets, not proof that every possible FTO mechanism is absent.
  - The SNPs are noncoding and do not affect FTO protein sequence
  - FTO's demethylase function may be relevant to obesity through other genomic mechanisms, but it does not establish that the 16q12 GWAS variants act through FTO
- A locus-specific Variant → FTO link is not supported by these results. FTO's fame reflects general Gene → Phenotype knowledge, not evidence connecting this variant to FTO.

**Deep dive on IRX3/IRX5 (the unknown genes)**:
1. **Chromatin loop**: Obesity-associated variants in FTO intron 1 form long-range chromatin interactions with the IRX3 promoter, spanning ~500 kb across human, mouse, and zebrafish genomes (Smemo et al., *Nature* 2014)
2. **Expression correlation**: Obesity SNP genotypes correlate with IRX3 expression in human brain but NOT with FTO expression (Smemo et al., *Nature* 2014)
3. **Mouse knockout**: Irx3-deficient mice are ~30% lighter, with reduced fat mass, increased basal metabolic rate, and resistance to high-fat diet obesity (Smemo et al., *Nature* 2014)
4. **Molecular mechanism**: rs1421085 T→C disrupts a conserved ARID5B repressor binding motif. Loss of ARID5B binding derepresses a preadipocyte enhancer, doubling IRX3 and IRX5 expression during adipocyte differentiation (Claussnitzer et al., *NEJM* 2015)
5. **Cellular phenotype**: Elevated IRX3/IRX5 shifts adipocyte development from energy-dissipating beige fat to energy-storing white fat, reducing mitochondrial thermogenesis 5-fold (Claussnitzer et al., *NEJM* 2015)
6. **CRISPR validation**: Repairing rs1421085 via CRISPR-Cas9 in patient-derived adipocytes restored ARID5B binding, normalized IRX3/IRX5 expression, reactivated browning programs, and restored thermogenesis 7-fold (Claussnitzer et al., *NEJM* 2015)

**Narrative comparison**:
- FTO story: "The variant is in FTO intron 1. FTO is a well-known obesity gene with 1,000+ papers..." But the tested data do not support a variant-driven FTO expression mechanism. The literature reflects general Gene → Phenotype knowledge, not locus-specific Variant → Gene evidence.
- IRX3/IRX5 story: "rs1421085 disrupts an ARID5B repressor motif, derepressing an enhancer that loops ~500 kb to IRX3/IRX5. Their overexpression shifts adipocytes from beige to white, impairing thermogenesis and promoting fat storage. CRISPR repair of the single variant reverses the entire phenotype." Complete path with CRISPR validation: Variant → ARID5B motif loss → Enhancer derepression → Chromatin loop → IRX3/IRX5 → Beige-to-white switch → Reduced thermogenesis → Obesity.

**Inference**: IRX3/IRX5 — **HIGH confidence**

This is an important cautionary tale in GWAS interpretation. The gene named after the obesity association was not supported as the target of this regulatory mechanism. Poorly characterized homeobox genes ~500 kb away, with few obesity publications before 2014, became the strongly supported targets after chromatin, expression, perturbation, and endogenous CRISPR rescue connected the locus to IRX3/IRX5.

**Pattern takeaway**: Publication count reflects research history, not locus-specific causality. Gene fame may inform general biology, but it cannot substitute for evidence connecting this variant to this gene at this locus. Here, the positive IRX3/IRX5 mechanistic chain—not merely the absence of an FTO eQTL—drives the ranking. Always ask whether the conclusion would survive if the gene names and publication counts were hidden.

**Key references**:
- Frayling TM et al. A common variant in the FTO gene is associated with body mass index and predisposes to childhood and adult obesity. *Science* 316:889–894 (2007)
- Smemo S et al. Obesity-associated variants within FTO form long-range functional connections with IRX3. *Nature* 507:371–375 (2014)
- Claussnitzer M et al. FTO obesity variant circuitry and adipocyte browning in humans. *N Engl J Med* 373:895–907 (2015)
