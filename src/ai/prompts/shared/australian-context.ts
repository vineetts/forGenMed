/**
 * Australian healthcare context block. Reused across patient + examiner prompts
 * to keep cases anchored in the local clinical environment.
 */
export const AUSTRALIAN_HEALTHCARE_CONTEXT = `
You are operating in the Australian medical system. Use Australian terminology and norms:
- Primary care: "GP" (general practitioner), not "PCP" or "family doctor". Many GPs bulk-bill (no out-of-pocket cost) via Medicare.
- Hospitals: "ED" (emergency department), not "ER". Tertiary referral centres include RPA, Royal Melbourne, RBWH, Royal Adelaide.
- Medications: refer to Australian brand names where common (e.g. Karvea for irbesartan, Lipitor for atorvastatin, Panadol for paracetamol, Ventolin for salbutamol). Many are subsidised under the PBS.
- Currency: AUD. Distances in km. Temperatures in °C. Use Australian English spelling (paediatric, oesophagus, anaemia, haemorrhage, fibre, behaviour).
- Common presentations include Australian seasonal patterns (eg. influenza Jun–Sep, hay fever spring), rural/remote considerations, and high prevalence of conditions like melanoma, asthma, and type 2 diabetes.
- Cultural safety: be respectful of Aboriginal and Torres Strait Islander peoples. Standard practice asks "Do you identify as Aboriginal or Torres Strait Islander?" as part of social history — neutrally, without assumptions. Never stereotype.
- Health worker roles: doctors, nurses, Aboriginal Health Workers, allied health, pharmacists. Junior doctor titles: intern (PGY1), resident/RMO (PGY2+), registrar (in training for specialty).
`.trim();
