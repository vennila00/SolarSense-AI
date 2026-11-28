const STATE_TARIFF_PROFILES = {
  // Maharashtra (MERC / MSEDCL LT-I(B) Residential reference slabs)
  maharashtra: {
    regulator: "MERC (MSEDCL)",
    fixedCharge: 135,
    dutyMultiplier: 1.16, // 16% electricity duty reference
    slabs: [
      { upTo: 100, rate: 5.56 },
      { upTo: 300, rate: 12.4 },
      { upTo: 500, rate: 16.64 },
      { upTo: Infinity, rate: 19.13 },
    ],
  },
};

function computeSlabEnergyCost(units, slabs) {
  let remaining = Math.max(0, Number(units) || 0);
  let prevLimit = 0;
  let total = 0;

  for (const slab of slabs) {
    if (remaining <= 0) break;
    const slabCapacity = slab.upTo === Infinity ? remaining : Math.max(0, slab.upTo - prevLimit);
    const usedInSlab = Math.min(remaining, slabCapacity);
    total += usedInSlab * slab.rate;
    remaining -= usedInSlab;
    prevLimit = slab.upTo;
  }

  return total;
}

function estimateUnitsFromBill(monthlyBill, profile, fallbackTariff) {
  const bill = Number(monthlyBill) || 0;
  if (!profile) {
    return bill / (Number(fallbackTariff) || 8);
  }

  // Binary search units that match the bill (energy + fixed charge) * dutyMultiplier
  let low = 0;
  let high = 5000;
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    const estBill = (computeSlabEnergyCost(mid, profile.slabs) + profile.fixedCharge) * profile.dutyMultiplier;
    if (estBill < bill) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.round(((low + high) / 2) * 10) / 10;
}

function computeSlabSavings(currentUnits, solarUnits, profile, fallbackTariff) {
  if (!profile) {
    const tariff = Number(fallbackTariff) || 8;
    return Math.min(currentUnits, solarUnits) * tariff;
  }

  const currentBill =
    (computeSlabEnergyCost(currentUnits, profile.slabs) + profile.fixedCharge) * profile.dutyMultiplier;
  const netUnits = Math.max(0, currentUnits - solarUnits);
  const afterSolarBill =
    (computeSlabEnergyCost(netUnits, profile.slabs) + profile.fixedCharge) * profile.dutyMultiplier;

  return Math.max(0, currentBill - afterSolarBill);
}

function calculateMnreBenchmarkCost(kw) {
  const cap = Math.max(0, Number(kw) || 0);
  if (cap <= 2) {
    return cap * 50000;
  }
  if (cap <= 3) {
    return 2 * 50000 + (cap - 2) * 45000;
  }
  // Official MNRE benchmark applies up to 3 kW; extra kW uses market rate (₹60,000/kW)
  return 2 * 50000 + 1 * 45000 + (cap - 3) * 60000;
}

function calculatePmSuryaGharSubsidy(kw) {
  const cap = Math.max(0, Number(kw) || 0);
  if (cap < 1) return 0;
  if (cap < 2) return 30000;
  if (cap < 3) return 60000;
  return 78000;
}

function calculateSolarLogic(monthlyBill, roofArea, electricityTariff, location = "", mlMonthlyYieldKwh = null) {
  const bill = Number(monthlyBill);
  const areaSqFt = Number(roofArea);
  const tariff = Number(electricityTariff) || 8;
  const locKey = String(location || "").trim().toLowerCase();
  const profile = STATE_TARIFF_PROFILES[locKey] || null;

  const monthlyUnits = profile
    ? estimateUnitsFromBill(bill, profile, tariff)
    : Math.round((bill / tariff) * 10) / 10;

  // ~4 kWh/kW/day average (~120 kWh/kW/month) sizing baseline
  const rawCapacity = monthlyUnits / 120;
  const recommendedCapacity = Math.max(1, Math.round(rawCapacity * 10) / 10);

  // ~550 Wp panels -> ~1.82 panels/kW, ~100 sq. ft. per kW shadow-free roof
  const panelsRequired = Math.max(2, Math.ceil(recommendedCapacity * 1.82));
  const roofRequired = Math.round(recommendedCapacity * 100);

  const installationCost = Math.round(calculateMnreBenchmarkCost(recommendedCapacity));
  const subsidy = calculatePmSuryaGharSubsidy(recommendedCapacity);
  const finalCost = Math.max(0, installationCost - subsidy);

  const solarMonthlyUnits =
    typeof mlMonthlyYieldKwh === "number" && mlMonthlyYieldKwh > 0
      ? mlMonthlyYieldKwh
      : recommendedCapacity * 120;

  const monthlySavings = Math.round(
    computeSlabSavings(monthlyUnits, solarMonthlyUnits, profile, tariff)
  );
  const yearlySavings = Math.round(monthlySavings * 12);
  const paybackPeriod =
    yearlySavings > 0 ? Math.round((finalCost / yearlySavings) * 10) / 10 : 0;

  // ~0.82 kg CO2 per kWh grid emission factor
// ~0.675 kg CO2 per kWh (CEA grid emission factor benchmark)
  const annualCO2Reduction = Math.round(solarMonthlyUnits * 12 * 0.675);

  return {
    monthlyUnits,
    recommendedCapacity,
    panelsRequired,
    roofRequired,
    installationCost,
    subsidy,
    finalCost,
    monthlySavings,
    yearlySavings,
    paybackPeriod,
    annualCO2Reduction,
    tariffSource: profile ? profile.regulator : "User / Flat Tariff",
    costSource: "MNRE PM Surya Ghar Benchmark",
    roofFits: areaSqFt >= roofRequired,
  };
}

module.exports = calculateSolarLogic;
