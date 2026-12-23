// India — FY 2026-27 (AY 2027-28). New/old regime slabs, Section 87A rebate,
// marginal relief and 4% cess. Figures retained from Budget 2025 by Budget 2026;
// checked against the statutory slab arithmetic.
import { NEW_REGIME, OLD_REGIME, TAX_YEAR, computeTax } from "../../lib/incometax.js";

export const label = `India (FY ${TAX_YEAR.fy})`;

export function run(check) {
  // New regime: the headline "no tax up to ₹12L taxable" (full 87A rebate).
  check("new regime ₹12,00,000 -> ₹0 (rebate)", computeTax(1200000, NEW_REGIME).total, 0);
  check("new regime ₹8,00,000 -> ₹0 (rebate)", computeTax(800000, NEW_REGIME).total, 0);

  // New regime above the rebate: ₹16,00,000 taxable.
  // slab = 5%×4L + 10%×4L + 15%×4L = 120,000; +4% cess = 124,800.
  check("new regime ₹16,00,000 slab", computeTax(1600000, NEW_REGIME).base, 120000);
  check("new regime ₹16,00,000 total (incl. cess)", computeTax(1600000, NEW_REGIME).total, 124800);

  // Marginal relief just above ₹12L: at ₹12,10,000 the tax cannot exceed the
  // ₹10,000 of income over the threshold (pre-cess), then cess applies.
  check("new regime ₹12,10,000 marginal relief", computeTax(1210000, NEW_REGIME).total, Math.round(10000 * 1.04));

  // Old regime: ₹10,00,000 taxable.
  // slab = 5%×2.5L + 20%×5L = 12,500 + 100,000 = 112,500; +4% cess = 117,000.
  check("old regime ₹10,00,000 slab", computeTax(1000000, OLD_REGIME).base, 112500);
  check("old regime ₹10,00,000 total", computeTax(1000000, OLD_REGIME).total, 117000);

  // Old regime 87A rebate: ₹5,00,000 taxable -> tax fully rebated to ₹0.
  check("old regime ₹5,00,000 -> ₹0 (rebate)", computeTax(500000, OLD_REGIME).total, 0);

  // Surcharge: nil at exactly ₹50L, then marginal relief just above it
  // (worked example in lib/tax/research/IN.md §12.3).
  check("new regime ₹50,00,000 no surcharge", computeTax(5000000, NEW_REGIME).total, 1123200);
  check("new regime ₹51,00,000 surcharge with relief", computeTax(5100000, NEW_REGIME).total, 1227200);
  // ₹80L: slab 3L + 30%×56L = 19,80,000; +10% = 21,78,000; +4% = 22,65,120.
  check("new regime ₹80,00,000 full 10% surcharge", computeTax(8000000, NEW_REGIME).total, 2265120);
  // ₹1.01cr: at ₹1cr 25,80,000×1.1 = 28,38,000; +1L = 29,38,000; +4%.
  check("new regime ₹1,01,00,000 relief at 1 crore", computeTax(10100000, NEW_REGIME).total, 3055520);
  // ₹3cr: slab 85,80,000; +25% = 1,07,25,000; +4% = 1,11,54,000.
  check("new regime ₹3 crore 25% surcharge", computeTax(30000000, NEW_REGIME).total, 11154000);
  // ₹10cr: new regime stays at 25%, old regime goes to 37%.
  check("new regime capped at 25%", computeTax(100000000, NEW_REGIME).surchargeRate, 25);
  check("old regime ₹10 crore 37% surcharge", computeTax(100000000, OLD_REGIME).total, Math.round(29812500 * 1.37 * 1.04));
  // Just above a threshold an extra rupee never costs more than itself + cess.
  for (const [name, regime] of [["new", NEW_REGIME], ["old", OLD_REGIME]]) {
    let worst = 0;
    for (const { over } of regime.surcharge) {
      for (let ti = over - 5000; ti < over + 3000000; ti += 5000) {
        worst = Math.max(worst, (computeTax(ti + 5000, regime).total - computeTax(ti, regime).total) / 5000);
      }
    }
    check(`${name} regime marginal rate never above 104%`, worst <= 1.0402 ? 1 : 0, 1);
  }

  // Year label moved to the current financial year.
  check("tax year is FY 2026-27", TAX_YEAR.fy === "2026-27" ? 1 : 0, 1);
}
