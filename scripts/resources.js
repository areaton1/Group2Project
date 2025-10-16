// Resources page enhancements: CSV (Excel) and PDF downloads
// Vanilla JS, no external libraries
import { getCurrentUser } from './auth.js';

function initResourcesExports() {
  const pdfBtn = document.getElementById('downloadChecklistPdf');
  const csvBtn = document.getElementById('downloadEnergyCsv');

  if (pdfBtn) {
    pdfBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openChecklistPrintWindow();
    });
  }

  if (csvBtn) {
    csvBtn.addEventListener('click', (e) => {
      e.preventDefault();
      downloadEnergyTrackingCsv();
    });
  }
}

function downloadEnergyTrackingCsv() {
  const headers = [
    'Month',
    'kWh Used',
    'Cost (USD)',
    'CO2 (kg)',
    'Target kWh',
    'Notes'
  ];

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  const rows = [headers.join(',')];
  for (const month of months) {
    rows.push([month, '', '', '', '', ''].join(','));
  }

  // UTF-8 BOM for Excel compatibility on Windows
  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'energy-tracking-sheet.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function openChecklistPrintWindow() {
  const html = getChecklistPrintableHtml();
  const w = window.open('', '_blank');
  if (!w) { alert('Pop-up was blocked. Please allow pop-ups to generate the PDF.'); return; }
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.addEventListener('load', () => {
    w.focus();
    // Print dialog lets user save as PDF
    w.print();
  });
  w.addEventListener('afterprint', () => {
    try { w.close(); } catch (_) {}
  });
}

function getChecklistPrintableHtml() {
  const now = new Date();
  const today = now.toLocaleDateString();
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const userSuffix = user ? ` · ${user.displayName}${user.email ? ` (${user.email})` : ''}` : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Energy-Saving Checklist</title>
    <style>
      :root { --accent: #198754; --muted: #6c757d; }
      * { box-sizing: border-box; }
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, sans-serif; margin: 24px; color: #212529; }
      h1 { margin: 0 0 4px; font-size: 24px; color: var(--accent); }
      h2 { margin: 24px 0 8px; font-size: 16px; color: var(--accent); }
      p.small { margin: 0 0 16px; color: var(--muted); }
      .section { border: 1px solid #dee2e6; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
      ul { list-style: none; padding: 0; margin: 0; columns: 1; }
      li { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
       input[type="checkbox"] { transform: scale(1.2); accent-color: var(--accent); }
       label { display: inline-flex; align-items: center; gap: 8px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
      .footer { margin-top: 16px; font-size: 12px; color: var(--muted); }
      @page { margin: 20mm; }
      @media print { .footer { position: fixed; bottom: 12mm; left: 20mm; right: 20mm; } }
    </style>
  </head>
  <body>
    <header>
      <h1>Energy-Saving Checklist</h1>
      <p class="small">Generated ${today}${userSuffix} · EcoQuest</p>
    </header>

    <div class="grid">
      <section class="section">
        <h2>Lighting</h2>
        <ul>
          <li><label><input type="checkbox" /> Switch to LED bulbs</label></li>
          <li><label><input type="checkbox" /> Install motion sensors</label></li>
          <li><label><input type="checkbox" /> Use natural light</label></li>
          <li><label><input type="checkbox" /> Turn off when not needed</label></li>
        </ul>
      </section>

      <section class="section">
        <h2>HVAC</h2>
        <ul>
          <li><label><input type="checkbox" /> Program thermostat</label></li>
          <li><label><input type="checkbox" /> Clean air filters</label></li>
          <li><label><input type="checkbox" /> Seal air leaks</label></li>
          <li><label><input type="checkbox" /> Use ceiling fans</label></li>
        </ul>
      </section>
    </div>

    <div class="grid">
      <section class="section">
        <h2>Appliances</h2>
        <ul>
          <li><label><input type="checkbox" /> Enable energy-saver modes</label></li>
          <li><label><input type="checkbox" /> Replace old fridge (ENERGY STAR)</label></li>
          <li><label><input type="checkbox" /> Air-dry dishes when possible</label></li>
          <li><label><input type="checkbox" /> Full loads for dishwasher</label></li>
        </ul>
      </section>

      <section class="section">
        <h2>Water Heating</h2>
        <ul>
          <li><label><input type="checkbox" /> Set water heater to 120°F (49°C)</label></li>
          <li><label><input type="checkbox" /> Insulate hot-water pipes</label></li>
          <li><label><input type="checkbox" /> Install low-flow showerheads</label></li>
          <li><label><input type="checkbox" /> Fix leaks promptly</label></li>
        </ul>
      </section>
    </div>

    <div class="grid">
      <section class="section">
        <h2>Electronics & Standby</h2>
        <ul>
          <li><label><input type="checkbox" /> Use smart power strips</label></li>
          <li><label><input type="checkbox" /> Disable always-on features</label></li>
          <li><label><input type="checkbox" /> Laptop power settings: balanced</label></li>
          <li><label><input type="checkbox" /> Sleep monitors/TVs when idle</label></li>
        </ul>
      </section>

      <section class="section">
        <h2>Insulation & Envelope</h2>
        <ul>
          <li><label><input type="checkbox" /> Weatherstrip doors/windows</label></li>
          <li><label><input type="checkbox" /> Add attic insulation if needed</label></li>
          <li><label><input type="checkbox" /> Close fireplace damper when off</label></li>
          <li><label><input type="checkbox" /> Shade windows in summer</label></li>
        </ul>
      </section>
    </div>

    

    <section class="section">
      <h2>Renewables & Next Steps</h2>
      <ul>
        <li><label><input type="checkbox" /> Community solar or green tariff</label></li>
        <li><label><input type="checkbox" /> Home solar assessment</label></li>
        <li><label><input type="checkbox" /> Heat pump evaluation</label></li>
        <li><label><input type="checkbox" /> Rebate/incentive check</label></li>
      </ul>
    </section>

    <section class="section">
      <h2>Kitchen & Laundry</h2>
      <ul>
        <li><label><input type="checkbox" /> Wash clothes cold</label></li>
        <li><label><input type="checkbox" /> Clean dryer lint filter</label></li>
        <li><label><input type="checkbox" /> Batch cook; use lids</label></li>
        <li><label><input type="checkbox" /> Use microwave/air fryer when suitable</label></li>
      </ul>
    </section>

    <section class="section">
      <h2>Behavior</h2>
      <ul>
        <li><label><input type="checkbox" /> Create an energy schedule</label></li>
        <li><label><input type="checkbox" /> Off-peak usage where available</label></li>
        <li><label><input type="checkbox" /> Set reduction goal (kWh/month)</label></li>
        <li><label><input type="checkbox" /> Track bills and progress</label></li>
      </ul>
    </section>

    <section class="section">
      <h2>Notes</h2>
      <div style="min-height: 120px; border: 1px solid #dee2e6; border-radius: 6px;"></div>
    </section>

    <div class="grid-3">
      <section class="section">
        <h2>Targets</h2>
        <ul>
          <li><label><input type="checkbox" /> Reduce usage by ____ kWh/month</label></li>
          <li><label><input type="checkbox" /> Cut bill by $____/month</label></li>
        </ul>
      </section>
      <section class="section">
        <h2>Verification</h2>
        <ul>
          <li><label><input type="checkbox" /> Baseline bill captured</label></li>
          <li><label><input type="checkbox" /> 30-day follow-up set</label></li>
        </ul>
      </section>
      <section class="section">
        <h2>Sign-off</h2>
        <div style="height: 64px; border: 1px dashed #ced4da; border-radius: 6px; margin-bottom: 8px;"></div>
        <p class="small">Signature / Date</p>
      </section>
    </div>

    <div class="footer">Tip: Use your browser's "Save as PDF" option in the print dialog.</div>
  </body>
</html>`;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initResourcesExports);
} else {
  initResourcesExports();
}


