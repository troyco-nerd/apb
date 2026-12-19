# Spanish content needing qualified human review before production

Nothing below blocks development or preview. All of it should be reviewed by a bilingual professional (and, for legal text, an Arkansas attorney) **before the Spanish site is deployed to production.** After review, set `reviewStatus: reviewed` in the post front matter (blog) and record the reviewer/date in the table at the bottom.

## 1. Legal and compliance pages (highest priority)
- Attorney and bilingual sign-off required for `/privacy/` and `/es/privacidad/`. Verify GA4 and GoHighLevel cookie behavior, session attribution, Turnstile verification and CRM/SMS disclosures against live settings. Decide whether a notice or prior consent is needed for the intended markets (KNOWN-ISSUES.md #3).
- `/es/terminos-y-condiciones/` (terms and conditions).
- **SMS consent language** (transactional + marketing checkboxes and the expandable disclosures), in `src/i18n/ui.js` under `es.sms`. TCPA/CTIA wording must be equivalent to the English text. This text appears on every Spanish lead form.
- Confirm whether automated follow-up can arrive in English and approve “Los mensajes de texto automáticos de seguimiento pueden llegar en inglés” in the SMS notice, terms and privacy policy. Test the carrier commands STOP and HELP with the messaging provider.
- Confirm “Envíe el formulario en español. La atención telefónica puede ser en inglés.” The link goes to the Spanish contact form. No live Spanish phone service is promised.
- Form validation/error/success messages (`ui.js`).

## 2. Spanish pages with foreclosure / probate / senior-transition content
- `/es/evitar-ejecucion-hipotecaria/`, `/es/vender-casa-heredada-sucesion/` (probate form is a known issue, KNOWN-ISSUES.md #1), `/es/transicion-a-vivienda-para-mayores/`, `/es/recursos-cuidado-de-mayores/`, `/es/recursos/`.
- Terminology to confirm: *ejecución hipotecaria* (foreclosure), *sucesión / probate* (kept as "probate (sucesión)"), *representante personal*, *albacea*, *herederos*, *escritura*. See `src/i18n/glossary.md`.

## 3. Blog posts flagged `legal-review-required` (39 of 58)
These cover foreclosure, probate, divorce, landlord/tenant, trusts, taxes and closing costs. The English source itself has internal inconsistencies for several (waiting periods, thresholds, notice lengths), logged in SOURCE-ISSUES.md. **Resolve in English first**, then update the Spanish.
- `asumir-una-hipoteca-en-un-divorcio-en-arkansas`
- `como-el-tribunal-de-sucesiones-de-arkansas-afecta-la-venta-de-una-propiedad`
- `como-obtener-un-divorcio-en-arkansas-y-manejar-los-bienes`
- `como-obtener-un-divorcio-gratis-en-arkansas`
- `como-poner-una-propiedad-en-un-fideicomiso-en-arkansas-paso-a-paso`
- `como-presentar-un-divorcio-en-arkansas-sin-abogado`
- `como-puedo-salvar-mi-casa-de-una-ejecucion-hipotecaria-en-arkansas`
- `como-saber-si-hay-un-gravamen-sobre-una-propiedad-en-arkansas`
- `como-sacar-a-los-inquilinos-de-una-propiedad-en-arkansas`
- `conceptos-basicos-del-impuesto-a-la-propiedad-en-arkansas-para-quienes-van-a-vender`
- `costos-de-cierre-para-vendedores-en-arkansas-lo-que-realmente-pagara`
- `costos-de-cierre-promedio-para-vendedores-en-arkansas`
- `cronograma-de-la-sucesion-en-arkansas-que-deben-esperar-los-propietarios`
- `cuanto-tiempo-puede-vivir-un-beneficiario-en-una-propiedad-de-un-fideicomiso-en-arkansas`
- `cuanto-tiempo-tiene-para-transferir-una-propiedad-despues-de-un-fallecimiento-en-arkansas`
- `cuanto-tiempo-tiene-un-heredero-para-reclamar-su-herencia-en-arkansas`
- `divorcio-de-mutuo-acuerdo-en-arkansas-y-venta-de-la-casa-matrimonial`
- `divorcio-en-arkansas-y-reglas-sobre-bienes-matrimoniales`
- `divorcio-y-venta-de-una-casa-en-arkansas-que-esperar`
- `ejecuciones-hipotecarias-en-arkansas-lo-que-deben-saber-los-propietarios`
- `el-tribunal-de-sucesiones-en-little-rock-arkansas-y-como-afecta-las-ventas-de-bienes-raices`
- `entender-el-impuesto-sobre-bienes-personales-en-arkansas-antes-de-vender-su-casa`
- `formularios-gratis-para-vender-una-casa-por-su-cuenta-lo-que-necesitan-los-vendedores-de-arkansas`
- `ganancias-de-capital-en-propiedades-heredadas-en-arkansas-lo-que-deben-saber-los-vendedores`
- `lo-que-un-arrendador-no-puede-hacer-en-arkansas-segun-la-ley-estatal`
- `propietario-que-vende-una-propiedad-en-arkansas-lo-que-debe-saber`
- `que-tan-rapido-se-vendera-mi-casa-en-el-mercado-de-arkansas`
- `quien-es-dueno-de-la-propiedad-en-un-fideicomiso-revocable-en-arkansas`
- `quien-paga-el-impuesto-sobre-ganancias-de-capital-en-un-patrimonio-de-una-persona-fallecida-en-arkansas`
- `reglas-del-aviso-de-desalojo-en-arkansas-explicadas`
- `se-puede-hacer-que-un-inquilino-se-vaya-voluntariamente-en-arkansas`
- `se-puede-sacar-una-propiedad-de-un-fideicomiso-en-arkansas`
- `sucesion-intestada-en-arkansas-que-pasa-cuando-no-hay-testamento`
- `sucesion-sin-testamento-en-arkansas-y-opciones-para-vender-la-propiedad`
- `transferencia-de-propiedad-despues-de-un-fallecimiento-sin-testamento-en-arkansas`
- `vender-la-casa-antes-o-despues-del-divorcio-en-arkansas`
- `vender-mi-casa-rapido-antes-de-la-ejecucion-hipotecaria-en-arkansas`
- `vender-una-casa-durante-un-divorcio-en-arkansas`
- `venta-en-sucesion-en-arkansas-lo-que-las-familias-deben-saber`

The other 19 posts are `draft` (translated, lower risk, still worth a native-speaker read).

## 4. Testimonials and factual claims
- Testimonials are translated with a note that they were originally written in English. Confirm the owner and reviewers are comfortable with translated quotes. No reviews were invented.
- Statistics, timelines and fee ranges are translated as written; several are unsourced (SOURCE-ISSUES.md).

## 5. Review log
| Item | Reviewer | Date | Result |
|---|---|---|---|
| (none yet) | | | |
