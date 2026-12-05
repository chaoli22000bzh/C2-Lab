# Suivi Codex de finalisation réseau

## Ouverture

- Dépôt C2-Lab, base `494242e4a9d82a933450ea17839a95d784645c28`.
- Lot A : revue des miroirs et des imports, puis recette Node inter-dépôts.

## Lot A — miroirs vérifiés et synchronisés

Sources : R2D3 `a6bea6e`, C2-Lab main `494242e`, ancien lot IPv4 C2-Lab `e8dec660`. Le lot IPv4 du Lab ne changeait que le Core principal (blob `640ca87f`). Le Core convergé reprend ces apports et le parseur validé par Codex.

| Fichier dans `r2d3-v1/` | Traitement |
|---|---|
| `asset-profiles.js`, `r2d3-core.js`, `ethernet-switching-v1.js`, `router-dhcp-service-v1.js`, `stp-v1.js`, `print-service-v1.js` | Miroirs stricts, vérifiés byte pour byte contre R2D3. |
| `mfc-scan-usb-v1/ethernet-switching-v1.js` | Même miroir de commutation, conserve son import relatif du Core spécialisé. |
| `router-routing-v01.js` | Applique les trois changements Fibre sans reprendre la façade logique R2D3. Les bancs routeur, PAT et VPN conservent leurs imports. |
| `switch-admin-ui-v1.js` | Affiche les ports LC. L'administration de gestion conserve le chemin autonome utilisé par le banc. |
| `mfc-scan-usb-v1/print-service-v1.js` | Sélection des ports LC dans les deux prédicats. Le journal versionné et l’observation autonome de connectivité sont préservés. |
| Registres spécialisés MFC et StorageCore, Core MFC | Variantes préservées. Les deux pages de banc chargent leur registre local, et la commutation MFC charge son Core local. Pas d’écrasement ni d’introduction des adaptateurs assemblés absents du Lab. |

L’assertion MAC.2 du registre principal est passée d’une comparaison exacte de deux interfaces à la comparaison exacte des trois interfaces attendues, fibre comprise. Les assertions des variantes spécialisées conservent leur périmètre.

Node 22.23.5 : premier passage Lab 148/149, seul l’attendu historique de MAC.2 échouait. Après correction, **149/149**. R2D3 **960/960**. Contrôle A3.4 `lab` et `native` réussi. Intégration Identity Access R2D3 contre le Lab **10/10**. Aucun navigateur lancé.

Constat concerné : AUD-020, avec contributions aux preuves AUD-013/015/018/019. Les variantes et parcours manuels restent à recetter.
