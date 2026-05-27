import type { ScenarioInput, TaxationResult } from '../types';

const AGRIVOLTAICO_THRESHOLD_KWH = 260000;

export interface TaxRegimeInput {
  utileNetto: number;
  ricavi: number;
  produzioneAnnuaKWh: number;
  prezzoVenditaKWh: number;
  potenzaNominale: number;
  taxationClientType: 'persona_fisica' | 'persona_giuridica' | 'impresa_agricola';
  isAgrivoltaico: boolean;
  isGroundMountedPost2026: boolean;
  irpefBracket: number;
}

export function applyTaxRegime(input: TaxRegimeInput): TaxationResult {
  const {
    utileNetto,
    ricavi: ricaviVendita,
    produzioneAnnuaKWh,
    prezzoVenditaKWh,
    potenzaNominale,
    taxationClientType,
    isAgrivoltaico,
    isGroundMountedPost2026,
    irpefBracket,
  } = input;

  if (taxationClientType === 'impresa_agricola' && isAgrivoltaico && !isGroundMountedPost2026) {
    if (produzioneAnnuaKWh <= AGRIVOLTAICO_THRESHOLD_KWH) {
      return {
        regimeFiscale: 'Reddito Agrario',
        baseImponibile: 0,
        aliquota: 0,
        imposteAnnue: 0,
        quotaNonTassata: produzioneAnnuaKWh,
        quotaTassata: 0,
        note: `Produzione entro soglia di ${AGRIVOLTAICO_THRESHOLD_KWH.toLocaleString()} kWh/anno. Reddito classificato come agrario, non soggetto a tassazione separata (0% tasse).`,
      };
    } else {
      const quotaEccedente = produzioneAnnuaKWh - AGRIVOLTAICO_THRESHOLD_KWH;
      const ricaviEccedenti = quotaEccedente * prezzoVenditaKWh;
      const redditoImponibile = ricaviEccedenti * 0.25;
      const aliquotaIRPEF = irpefBracket;
      const imposte = redditoImponibile * (aliquotaIRPEF / 100);

      return {
        regimeFiscale: `Reddito Agrario (entro soglia) + Forfettario 25% → IRPEF ${aliquotaIRPEF}%`,
        baseImponibile: redditoImponibile,
        aliquota: aliquotaIRPEF,
        imposteAnnue: imposte,
        quotaNonTassata: AGRIVOLTAICO_THRESHOLD_KWH,
        quotaTassata: quotaEccedente,
        note: `Produzione oltre soglia di ${AGRIVOLTAICO_THRESHOLD_KWH.toLocaleString()} kWh/anno. Sul ricavo eccedente (${ricaviEccedenti.toFixed(0)} €), il 25% diventa imponibile (${redditoImponibile.toFixed(0)} €) tassato al ${aliquotaIRPEF}% IRPEF. Tassazione effettiva: ${((imposte / ricaviEccedenti) * 100).toFixed(1)}% sul ricavo eccedente.`,
      };
    }
  }

  if (isGroundMountedPost2026) {
    if (taxationClientType === 'persona_giuridica') {
      const ires = utileNetto * 0.24;
      const irap = utileNetto * 0.039;
      const imposte = ires + irap;
      const aliquotaEffettiva = ((imposte / utileNetto) * 100).toFixed(1);

      return {
        regimeFiscale: 'IRES 24% + IRAP 3,9% (Impianto a terra post-2026)',
        baseImponibile: utileNetto,
        aliquota: parseFloat(aliquotaEffettiva),
        imposteAnnue: imposte,
        note: `Impianto a terra post-2026: tassazione ordinaria. Utile netto: ${utileNetto.toFixed(0)} €. IRES (24%): ${ires.toFixed(0)} € + IRAP (3,9%): ${irap.toFixed(0)} €. Tassazione effettiva sull'utile: ~28%.`,
      };
    } else {
      const aliquotaIRPEF = irpefBracket;
      const imposte = utileNetto * (aliquotaIRPEF / 100);

      return {
        regimeFiscale: `IRPEF ${aliquotaIRPEF}% (Impianto a terra post-2026)`,
        baseImponibile: utileNetto,
        aliquota: aliquotaIRPEF,
        imposteAnnue: imposte,
        note: `Impianto a terra post-2026: tassazione ordinaria. Utile netto: ${utileNetto.toFixed(0)} € tassato al ${aliquotaIRPEF}% (più addizionali regionali/comunali). Tassazione effettiva: 25-35% sull'utile.`,
      };
    }
  }

  if (taxationClientType === 'persona_giuridica') {
    const ires = utileNetto * 0.24;
    const irap = utileNetto * 0.039;
    const imposte = ires + irap;
    const aliquotaEffettiva = utileNetto > 0 ? ((imposte / utileNetto) * 100).toFixed(1) : '0';

    let note = `Tassazione ordinaria su utile netto (${utileNetto.toFixed(0)} €). IRES (24%): ${ires.toFixed(0)} € + IRAP (3,9%): ${irap.toFixed(0)} €. Tassazione effettiva: ~28% sull'utile.`;
    if (potenzaNominale >= 20) {
      note += ' ⚠️ Obbligo P.IVA per impianti ≥ 20 kW.';
    }
    note += ' IVA (10-22%) su corrispettivo + ritenuta d\'acconto 4% applicata dal GSE.';

    return {
      regimeFiscale: 'IRES 24% + IRAP 3,9%',
      baseImponibile: utileNetto,
      aliquota: parseFloat(aliquotaEffettiva),
      imposteAnnue: imposte,
      note,
    };
  }

  if (taxationClientType === 'persona_fisica') {
    const imposte = utileNetto * (irpefBracket / 100);

    const note = `⚠️ La cessione diretta comporta la vendita integrale dell'energia prodotta. Per una persona fisica, ciò è considerato attività d'impresa a tutti gli effetti, con:
• Obbligo di apertura Partita IVA
• Tassazione ordinaria IRPEF (scaglione ${irpefBracket}%) sull'utile netto (${utileNetto.toFixed(0)} €)
• Obbligo di tenuta contabilità
• Plus: addizionali regionali/comunali (~3-5%) + eventuale INPS gestione separata
• Tassazione effettiva totale: 25-35% sull'utile netto
• Il regime forfettario 25% NON è applicabile alla cessione diretta`;

    return {
      regimeFiscale: `Reddito d'Impresa - IRPEF ${irpefBracket}%`,
      baseImponibile: utileNetto,
      aliquota: irpefBracket,
      imposteAnnue: imposte,
      note,
    };
  }

  if (taxationClientType === 'impresa_agricola') {
    const redditoImponibile = ricaviVendita * 0.25;
    const aliquotaIRPEF = irpefBracket;
    const imposte = redditoImponibile * (aliquotaIRPEF / 100);
    const tassazioneEffettiva = ((imposte / ricaviVendita) * 100).toFixed(1);

    return {
      regimeFiscale: `Forfettario 25% → IRPEF ${aliquotaIRPEF}% (Impresa Agricola)`,
      baseImponibile: redditoImponibile,
      aliquota: aliquotaIRPEF,
      imposteAnnue: imposte,
      note: `Impresa agricola senza agrivoltaico. Il 25% del ricavo (${redditoImponibile.toFixed(0)} €) diventa imponibile, tassato al ${aliquotaIRPEF}% IRPEF. Tassazione effettiva: ${tassazioneEffettiva}% sul ricavo totale.`,
    };
  }

  return {
    regimeFiscale: 'N/A',
    baseImponibile: 0,
    aliquota: 0,
    imposteAnnue: 0,
    note: 'Configurazione non prevista.',
  };
}

export function calculateEnergyTaxation(
  inputs: ScenarioInput,
  produzioneAnnuaKWh: number,
  prezzoVenditaKWh: number
): TaxationResult {
  if (inputs.projectType !== 'cessione') {
    return {
      regimeFiscale: 'N/A',
      baseImponibile: 0,
      aliquota: 0,
      imposteAnnue: 0,
      note: 'Tassazione non applicabile per Ritiro Dedicato',
    };
  }

  const ricaviVendita = produzioneAnnuaKWh * prezzoVenditaKWh;
  const costiOperativi = inputs.plantCapex * (inputs.opexPercentage / 100);
  const utileNetto = Math.max(0, ricaviVendita - costiOperativi);

  return applyTaxRegime({
    utileNetto,
    ricavi: ricaviVendita,
    produzioneAnnuaKWh,
    prezzoVenditaKWh,
    potenzaNominale: inputs.pvSize,
    taxationClientType: inputs.taxationClientType || 'persona_fisica',
    isAgrivoltaico: inputs.isAgrivoltaico || false,
    isGroundMountedPost2026: inputs.isGroundMountedPost2026 || false,
    irpefBracket: inputs.irpefBracket || 35,
  });
}

export function getTaxationWarnings(inputs: ScenarioInput): string[] {
  const warnings: string[] = [];

  if (inputs.projectType !== 'cessione') {
    return warnings;
  }

  if (inputs.taxationClientType === 'persona_fisica') {
    warnings.push('⚠️ Cessione Diretta + Persona Fisica: P.IVA obbligatoria per attività d\'impresa');
  }

  if (inputs.pvSize >= 20) {
    warnings.push('⚠️ Impianto ≥ 20 kW: Obbligo di apertura Partita IVA');
  }

  if (inputs.taxationClientType === 'impresa_agricola' && inputs.isAgrivoltaico) {
    warnings.push(
      `ℹ️ Agrivoltaico: Reddito agrario entro ${AGRIVOLTAICO_THRESHOLD_KWH.toLocaleString()} kWh/anno`
    );
  }

  if (inputs.isGroundMountedPost2026) {
    warnings.push('⚠️ Impianto a terra post-2026: Sempre tassazione ordinaria');
  }

  return warnings;
}
