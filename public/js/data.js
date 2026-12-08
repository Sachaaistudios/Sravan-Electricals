// SAMPLE CATALOGUE: replace names, prices and stock with real inventory.
// Pictures in images/ are drawn samples. For a real photo, add  image: "images/xyz.jpg"  to a product.
globalThis.CATEGORIES = [
  { id: "wires", name: "Wires & Cables", art: "cable", blurb: "House wiring, flexible and armoured cable" },
  { id: "switches", name: "Switches & Sockets", art: "switch", blurb: "Modular switches, sockets and regulators" },
  { id: "fans", name: "Fans", art: "fan", blurb: "Ceiling, BLDC, table and exhaust" },
  { id: "lighting", name: "Lighting", art: "bulb", blurb: "LED bulbs, battens, panels and floods" },
  { id: "switchgear", name: "Switchgear", art: "mcb", blurb: "MCB, RCCB and distribution boards" },
  { id: "appliances", name: "Appliances", art: "mixer", blurb: "Heaters, kettles, irons and mixers" }
];

(function () {
  // id, category, name, art, mrp, price, specs, flags
  const p = (id, cat, name, art, mrp, price, specs, extra) =>
    Object.assign({ id, cat, name, art, mrp, price, specs, stock: true }, extra);

  globalThis.PRODUCTS = [
    p("wire-1", "wires", "FR PVC Copper Wire 1.0 sq mm, 90 m", "cable", 1650, 1249, { "Conductor": "Copper", "Size": "1.0 sq mm", "Length": "90 m", "Insulation": "Flame retardant PVC" }),
    p("wire-15", "wires", "FR PVC Copper Wire 1.5 sq mm, 90 m", "cable", 2390, 1799, { "Conductor": "Copper", "Size": "1.5 sq mm", "Length": "90 m", "Insulation": "Flame retardant PVC" }, { featured: true }),
    p("wire-25", "wires", "FR PVC Copper Wire 2.5 sq mm, 90 m", "cable", 3850, 2949, { "Conductor": "Copper", "Size": "2.5 sq mm", "Length": "90 m", "Insulation": "Flame retardant PVC" }),
    p("cable-3c", "wires", "3 Core Flexible Copper Cable 1.5 sq mm (per metre)", "cable", 118, 89, { "Cores": "3", "Size": "1.5 sq mm", "Sold": "Per metre" }),
    p("cable-arm", "wires", "Armoured Aluminium Cable 4 Core 16 sq mm (per metre)", "cable", 410, 336, { "Cores": "4", "Size": "16 sq mm", "Armour": "Galvanised steel" }, { industrial: true }),

    p("sw-1way", "switches", "Modular One Way Switch 6A, White", "switch", 72, 49, { "Rating": "6 A", "Type": "One way", "Module": "1" }),
    p("sw-2way", "switches", "Modular Two Way Switch 16A, White", "switch", 168, 124, { "Rating": "16 A", "Type": "Two way", "Module": "1" }),
    p("soc-16", "switches", "3 Pin Socket with Shutter 6/16A", "socket", 235, 169, { "Rating": "6/16 A", "Safety": "Child shutter", "Module": "2" }, { featured: true }),
    p("reg-fan", "switches", "Step Type Fan Regulator, 2 Module", "switch", 520, 389, { "Steps": "5", "Module": "2" }),
    p("plate-8", "switches", "8 Module Cover Plate with Frame, Graphite", "socket", 460, 345, { "Module": "8", "Finish": "Graphite" }, { stock: false }),

    p("fan-ceil", "fans", "High Speed Ceiling Fan 1200 mm", "fan", 2450, 1699, { "Sweep": "1200 mm", "Power": "70 W", "Warranty": "2 years" }),
    p("fan-bldc", "fans", "BLDC Ceiling Fan with Remote 1200 mm", "fan", 4690, 3199, { "Sweep": "1200 mm", "Power": "32 W", "Control": "Remote", "Warranty": "5 years" }, { featured: true }),
    p("fan-table", "fans", "Table Fan 400 mm, 3 Speed", "fan", 2680, 2049, { "Sweep": "400 mm", "Speeds": "3" }),
    p("fan-exh", "fans", "Exhaust Fan 250 mm", "fan", 1890, 1379, { "Sweep": "250 mm", "Use": "Kitchen and bathroom" }),

    p("led-9", "lighting", "LED Bulb 9W Cool Daylight, Pack of 4", "bulb", 596, 339, { "Power": "9 W", "Base": "B22", "Pack": "4" }, { featured: true }),
    p("led-batten", "lighting", "LED Batten 20W, 4 ft", "panel", 549, 299, { "Power": "20 W", "Length": "4 ft" }),
    p("led-panel", "lighting", "Slim Round Panel Light 15W", "panel", 720, 449, { "Power": "15 W", "Mount": "Recessed" }),
    p("led-flood", "lighting", "Outdoor LED Flood Light 100W, IP65", "panel", 3200, 2199, { "Power": "100 W", "Protection": "IP65" }, { industrial: true }),

    p("mcb-sp", "switchgear", "MCB Single Pole 16A, C Curve", "mcb", 265, 189, { "Poles": "SP", "Rating": "16 A", "Breaking capacity": "10 kA" }),
    p("mcb-dp", "switchgear", "MCB Double Pole 32A, C Curve", "mcb", 790, 579, { "Poles": "DP", "Rating": "32 A", "Breaking capacity": "10 kA" }),
    p("rccb-40", "switchgear", "RCCB 40A 2 Pole, 30 mA", "mcb", 3150, 2279, { "Rating": "40 A", "Sensitivity": "30 mA", "Poles": "2" }, { featured: true }),
    p("db-8", "switchgear", "Distribution Board 8 Way SPN, Double Door", "box", 2100, 1569, { "Ways": "8", "Door": "Double" }, { industrial: true }),

    p("geyser-15", "appliances", "Storage Water Heater 15 L", "heater", 9890, 6799, { "Capacity": "15 L", "Power": "2000 W", "Tank warranty": "5 years" }, { featured: true }),
    p("kettle", "appliances", "Electric Kettle 1.5 L, Stainless Steel", "kettle", 1290, 799, { "Capacity": "1.5 L", "Power": "1500 W" }),
    p("mixer-750", "appliances", "Mixer Grinder 750W, 3 Jars", "mixer", 5490, 3649, { "Power": "750 W", "Jars": "3" }),
    p("iron-dry", "appliances", "Dry Iron 1000W, Non-stick", "iron", 995, 649, { "Power": "1000 W", "Soleplate": "Non-stick" })
  ];
})();

// Sample picture for each product. A product's own "image" always wins.
(function () {
  const special = {
    "wire-1": "wire-red", "wire-15": "wire-yellow", "wire-25": "wire-blue",
    "reg-fan": "switch-regulator", "plate-8": "cover-plate",
    "fan-table": "fan-table", "fan-exh": "fan-exhaust",
    "led-batten": "batten", "led-flood": "flood", "db-8": "distribution-board"
  };
  globalThis.PRODUCTS.forEach((p) => { p.image = p.image || "images/" + (special[p.id] || p.art) + ".svg"; });
})();
