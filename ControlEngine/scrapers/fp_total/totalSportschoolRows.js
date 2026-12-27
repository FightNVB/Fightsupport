// Keep the original display rows as evidence. Unverified locations must never
// replace canonical school links or be interpreted as a foreign gym exemption.
export function readSportschoolTable() {
      const clean = (value) => String(value ?? "")
        .replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      // FightPassport gebruikt tr.flexlist_row met vijf td's. De naam staat
      // in td[1], plaats in td[2], land in td[3], type in td[4].
      // Niet op zichtbaarheid van de hele tabel filteren: het geopende
      // dialoogvenster kan de tabel in een scrollcontainer tonen.
      // Lees uitsluitend de SPORTSCHOLEN-tegel van deze VA of een
      // zichtbaar dialoogvenster dat expliciet SPORTSCHOLEN heet.
            const visible = el => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
      };
      // SYS42 toont een eigen venster 'Sportscholen gekoppeld aan', niet altijd
      // een HTML-dialog. Identificeer de tabel daarom aan de unieke kolomkoppen.
      const tables = [...document.querySelectorAll("table")].filter(table => {
        if (!visible(table)) return false;
        const header = [...table.querySelectorAll("th, thead td, tr:first-child td")]
          .map(cell => clean(cell.textContent).toLowerCase());
        return header.some(h => h.includes("organisatie naam")) &&
          header.some(h => h === "plaats") && header.some(h => h === "land");
      });
      const rows = [...new Set(tables.flatMap(table => {
        // SYS42 kan de zichtbare gegevens in een flexlist buiten de
        // header-table plaatsen. Neem daarom ook sibling-rijen mee,
        // maar alleen binnen de direct bijbehorende grid-container.
        const grid = table.closest(".flexlist, .flexlist_container, .grid, .ui-dialog-content") || table.parentElement;
        return [...grid.querySelectorAll("tr.flexlist_row, tr")];
      }))];
      const candidates = [];
      for (const row of rows) {
        if (row.classList.contains("filler")) continue;
        const cells = [...row.children].filter(cell => cell.tagName === "TD");
        if (cells.length < 5) continue;
        const sportschool = clean(cells[1]?.textContent);
        const plaats = clean(cells[2]?.textContent);
        const land = clean(cells[3]?.textContent);
        if (!sportschool || /^organisatie\s*naam$/i.test(sportschool) || /^land$/i.test(land) || /^plaats$/i.test(plaats)) continue;
        const rect = row.getBoundingClientRect();
        const style = getComputedStyle(row);
        if (style.display === "none" || style.visibility === "hidden" ||
            rect.width === 0 || rect.height === 0) continue;
        candidates.push({
          sportschool, plaats, land,
          keurmerk_schild_gevonden: /(?:href|xlink:href)=["'][^"']*#img_132["']/i.test(String(row.innerHTML || ""))
        });
      }
      return candidates.length
        ? { ok: true, schools: candidates.map((school, index) => ({ ...school, is_huidig: index === candidates.length - 1 })) }
        : {
            ok: false,
            reason: "geen zichtbare sportschoolnaam in de tabel",
            rowsFound: rows.length,
            sampleCellCounts: rows.slice(0, 3).map(row => row.querySelectorAll("td").length)
          };
    }

export function schoolSnapshot(schools) {
  const source = Array.isArray(schools) ? schools : [];
  const missing = source.filter(row => !String(row.plaats ?? "").trim() || !String(row.land ?? "").trim());
  const incomplete = missing.length > 0;
  return {
    incomplete,
    source,
    verified: incomplete ? [] : source,
    message: incomplete ? "Plaats of land ontbreekt bij sportschool: " + missing.map(row => row.sportschool).join(", ") : null,
  };
}
