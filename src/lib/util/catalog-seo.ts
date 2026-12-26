// One entry per existing English storefront route. Keep prices and availability
// in Medusa. The same copy drives the page, search snippet and social preview.
type CatalogPage = {
  keyword: string
  heading: string
  description: string
}

type Section = "products" | "collections" | "categories"

const pages: Record<string, CatalogPage> = {
  "products/10113639": {
    keyword: "ABB S202-C10 price",
    heading: "ABB S202-C10 10A 2P MCB",
    description:
      "The ABB S202-C10 is a two-pole S200 miniature circuit breaker rated at 10 A. It has a C trip curve and a 6 kA breaking capacity.",
  },
  "products/710024000000085": {
    keyword: "CHINT NXB-63 2P C16",
    heading: "CHINT NXB-63 2P C16 MCB",
    description:
      "This CHINT NXB-63 miniature circuit breaker has two poles, a 16 A rating and a C trip curve. Its rated breaking capacity is 6 kA.",
  },
  "products/710024000000166": {
    keyword: "CHINT NXB-63 3P C32",
    heading: "CHINT NXB-63 3P C32 MCB",
    description:
      "The three-pole CHINT NXB-63 C32 is rated at 32 A with a 6 kA breaking capacity. Check the 3P marking when matching a replacement.",
  },
  "products/710020100005212": {
    keyword: "CHINT NB1-63DC 1P 6A",
    heading: "CHINT NB1-63DC 1P 6A DC Circuit Breaker",
    description:
      "The single-pole CHINT NB1-63DC has a 6 A rating, a C trip curve and a 6 kA breaking capacity. Check the DC voltage rating for your circuit.",
  },
  "products/710053600006557": {
    keyword: "CHINT NM1-125S/3300 125A price",
    heading: "CHINT NM1-125S/3300 125A G MCCB",
    description:
      "The CHINT NM1-125S/3300 125A G is a three-pole molded case circuit breaker with a thermal-magnetic trip unit and a 35 kA ultimate breaking capacity.",
  },
  "products/710053300000041": {
    keyword: "CHINT NXM-125S/3300 100A",
    heading: "CHINT NXM-125S/3300 100A MCCB",
    description:
      "This CHINT NXM-125S/3300 has a 100 A current rating, three poles and a thermal-magnetic trip unit. Its ultimate breaking capacity is 25 kA.",
  },
  "products/lc1d09m7c": {
    keyword: "Schneider LC1D09M7C 220V contactor",
    heading: "Schneider LC1D09M7C 220V Contactor",
    description:
      "The Schneider LC1D09M7C has a 220 V AC coil and three main poles rated at 9 A. It includes one normally open and one normally closed auxiliary contact.",
  },
  "products/lc1d25m7c": {
    keyword: "Schneider LC1D25M7C price",
    heading: "Schneider LC1D25M7C 25A Contactor",
    description:
      "The Schneider LC1D25M7C is a three-pole 25 A contactor with a 220 V AC coil for 50 or 60 Hz operation. Check the M7C suffix when ordering.",
  },
  "products/gv2me146": {
    keyword: "Schneider GV2ME146 6-10A",
    heading: "Schneider GV2ME146 6-10A Motor Breaker",
    description:
      "The Schneider GV2ME146 has a 6 to 10 A trip setting range and push-button controls. Match the setting range to the motor nameplate current.",
  },
  "products/gv2le32": {
    keyword: "Schneider GV2LE32 32A",
    heading: "Schneider GV2LE32 32A Motor Breaker",
    description:
      "The Schneider GV2LE32 is a 32 A motor circuit breaker with a toggle lever. Check the LE designation and operating mechanism before ordering.",
  },
  "products/3rv": {
    keyword: "Siemens 3RV motor protection circuit breaker",
    heading: "Siemens 3RV Motor Protection Breakers",
    description:
      "Siemens 3RV motor protection circuit breakers cover overloads and short circuits. Check the order number and setting range against the motor nameplate.",
  },
  "products/3rt": {
    keyword: "Siemens 3RT contactor price",
    heading: "Siemens 3RT Contactors",
    description:
      "Siemens 3RT contactors switch motors and other loads. Match the coil voltage and rated switching current before comparing prices across the series.",
  },
  "products/atv12h075m2": {
    keyword: "Schneider ATV12H075M2 price",
    heading: "Schneider ATV12H075M2 0.75 kW VFD",
    description:
      "The Schneider ATV12H075M2 is a 0.75 kW variable frequency drive with a single-phase 200 to 240 V AC input for small machinery.",
  },
  "products/atv320u07n4b": {
    keyword: "Schneider ATV320U07N4B 0.75kW",
    heading: "Schneider ATV320U07N4B 0.75kW VFD",
    description:
      "This Schneider ATV320U07N4B takes three-phase 380 to 500 V AC input. Check the 0.75 kW motor rating and the N4B suffix on your existing drive.",
  },
  "products/3axd50000747573": {
    keyword: "ABB ACS530-01-018A-4 price",
    heading: "ABB ACS530-01-018A-4 7.5 kW Drive",
    description:
      "The ABB ACS530-01-018A-4 is a 7.5 kW drive for three-phase 380 to 480 V AC supplies. Use order code 3AXD50000747573 to match this unit.",
  },
  "products/atv12hu15m2": {
    keyword: "Schneider ATV12HU15M2 single phase VFD",
    heading: "Schneider ATV12HU15M2 Single-Phase VFD",
    description:
      "The Schneider ATV12HU15M2 drives a 1.5 kW motor from a single-phase 200 to 240 V AC supply. Verify the input phase before ordering.",
  },
  "products/atv320d11n4b": {
    keyword: "Schneider ATV320D11N4B 11kW",
    heading: "Schneider ATV320D11N4B 11kW VFD",
    description:
      "The Schneider ATV320D11N4B is rated for an 11 kW motor and three-phase 380 to 500 V AC input. Check the drive dimensions for cabinet fit.",
  },
  "products/atv610d11n4": {
    keyword: "Schneider ATV610D11N4 price",
    heading: "Schneider ATV610D11N4 VFD",
    description:
      "The Schneider ATV610D11N4 supports 11 kW under light load and 7.5 kW under heavy load. Match the duty rating to your motor application.",
  },
  "products/3abd50000038959": {
    keyword: "ABB ACS580 7.5kW light duty drive",
    heading: "ABB ACS580 7.5kW Light Duty Drive",
    description:
      "ABB order code 3ABD50000038959 identifies an ACS580 drive rated at 7.5 kW for light duty and 5.5 kW for heavy duty, with three-phase 380 to 480 V input.",
  },
  "products/3abd00035966-d": {
    keyword: "ABB ACS880 11kW light duty VFD",
    heading: "ABB ACS880 11kW Light Duty VFD",
    description:
      "The ABB ACS880 drive with order code 3ABD00035966-D is rated at 11 kW for light duty and 7.5 kW for heavy duty. Its input is three-phase 380 to 415 V.",
  },
  "products/6es72881sr200aa1": {
    keyword: "Siemens 6ES7288-1SR20-0AA1 price",
    heading: "Siemens 6ES7288-1SR20-0AA1 PLC",
    description:
      "The Siemens 6ES7288-1SR20-0AA1 has 12 inputs and 8 outputs. Check the AC supply requirement when replacing this S7-200 SMART controller.",
  },
  "products/6es72881st200aa1": {
    keyword: "Siemens 6ES7288-1ST20-0AA1 PLC",
    heading: "Siemens 6ES7288-1ST20-0AA1 PLC",
    description:
      "This Siemens S7-200 SMART controller uses a 24 V DC supply and provides 12 digital inputs and 8 digital outputs. Verify the ST20 model code.",
  },
  "products/mhmf042l1u2m": {
    keyword: "Panasonic MHMF042L1U2M 400W servo motor",
    heading: "Panasonic MHMF042L1U2M 400W Servo Motor",
    description:
      "The Panasonic MHMF042L1U2M is a 400 W MINAS A6 servo motor with 1.27 Nm rated torque. Check the encoder and motor code against your machine.",
  },
  "products/mhmf082l1u2m": {
    keyword: "Panasonic MHMF082L1U2M price",
    heading: "Panasonic MHMF082L1U2M Servo Motor",
    description:
      "The Panasonic MHMF082L1U2M is a 750 W MINAS A6 servo motor rated at 2.39 Nm and 3,000 rpm. Confirm the motor code before ordering.",
  },

  "collections/s200": {
    keyword: "ABB S200 miniature circuit breaker",
    heading: "ABB S200 Miniature Circuit Breakers",
    description:
      "Read the model code before choosing an ABB S200 breaker. The S202-C10, for example, has two poles, a C trip curve and a 10 A rating.",
  },
  "collections/nxb-63": {
    keyword: "CHINT NXB-63 MCB price list",
    heading: "CHINT NXB-63 MCB Models",
    description:
      "Compare CHINT NXB-63 MCB prices for the same pole count and trip curve. A 2P C16 is a 16 A two-pole breaker, while a 3P C32 is rated at 32 A.",
  },
  "collections/nb1-63dc": {
    keyword: "CHINT NB1-63DC circuit breaker",
    heading: "CHINT NB1-63DC Circuit Breakers",
    description:
      "Check the DC voltage and pole count on your existing breaker before choosing a CHINT NB1-63DC. The 1P 6 A version has a C trip curve.",
  },
  "collections/nm1": {
    keyword: "CHINT NM1 MCCB price list",
    heading: "CHINT NM1 MCCB Models",
    description:
      "Compare CHINT NM1 MCCB prices by frame size and rated current. The 125S frame designation alone does not identify the trip rating or pole count.",
  },
  "collections/nxm": {
    keyword: "CHINT NXM molded case circuit breaker",
    heading: "CHINT NXM Molded Case Circuit Breakers",
    description:
      "Match the full CHINT NXM model code to the rated current. For example, the NXM-125S/3300 100A has three poles and a 25 kA ultimate breaking capacity.",
  },
  "collections/cdm1": {
    keyword: "DELIXI CDM1 3 pole MCCB",
    heading: "DELIXI CDM1 3-Pole MCCBs",
    description:
      "Looking for a three-pole DELIXI CDM1? Check the full order code, trip unit and mounting style. CDM1125L1253300 uses a fixed mount.",
  },
  "collections/cdm3s": {
    keyword: "DELIXI CDM3S circuit breaker price",
    heading: "DELIXI CDM3S Circuit Breakers",
    description:
      "To compare DELIXI CDM3S circuit breaker prices, match the frame size and breaking capacity. The M3S160S1603300 is a three-pole, 35 kA model.",
  },
  "collections/cdm3e": {
    keyword: "DELIXI CDM3E MCCB",
    heading: "DELIXI CDM3E MCCBs",
    description:
      "Use the full DELIXI CDM3E order code to identify the breaker. Check the frame size, trip settings and pole count against the existing unit.",
  },
  "collections/gv2": {
    keyword: "Schneider GV2 motor circuit breaker",
    heading: "Schneider GV2 Motor Circuit Breakers",
    description:
      "Compare GV2 motor circuit breakers by current range and control style. The GV2ME146 uses push buttons, while the GV2LE32 has a toggle lever.",
  },
  "collections/abb-acs-series": {
    keyword: "ABB ACS drive price list",
    heading: "ABB ACS Drive Models",
    description:
      "Compare ABB ACS drive prices at the same duty rating. An ACS580 rated at 7.5 kW for light duty may have a 5.5 kW heavy-duty rating.",
  },
  "collections/schneider-atv-series": {
    keyword: "Schneider Altivar drive price list",
    heading: "Schneider Altivar Drive Models",
    description:
      "Compare Schneider Altivar drive prices by input voltage, phase and motor power. ATV12 and ATV320 drives can share a kW rating but require different supplies.",
  },

  "categories/mcb": {
    keyword: "miniature circuit breaker supplier",
    heading: "Miniature Circuit Breakers (MCBs)",
    description:
      "Choosing a miniature circuit breaker supplier? Compare pole count, current rating and trip curve, then check whether your circuit requires AC or DC protection.",
  },
  "categories/mccb": {
    keyword: "molded case circuit breaker supplier",
    heading: "Molded Case Circuit Breakers (MCCBs)",
    description:
      "Compare molded case circuit breakers by rated current, trip unit and breaking capacity. Include the frame size and mounting type in supplier inquiries.",
  },
  "categories/contactor": {
    keyword: "industrial AC contactor supplier",
    heading: "Industrial AC Contactors",
    description:
      "Give your industrial AC contactor supplier the coil voltage and load current. The LC1D09M7C and LC1D25M7C both use 220 V AC coils but carry different loads.",
  },
  "categories/vfd": {
    keyword: "industrial variable frequency drive supplier",
    heading: "Industrial Variable Frequency Drives",
    description:
      "Check the motor nameplate and available input power before choosing a VFD supplier. Compare drive ratings for the same voltage, phase and duty cycle.",
  },
  "categories/plc": {
    keyword: "Siemens S7-200 SMART PLC price list",
    heading: "PLCs and Siemens S7-200 SMART Controllers",
    description:
      "Comparing Siemens S7-200 SMART PLC prices? Match the power supply and I/O count first. The SR20 and ST20 both have 20 I/O points but use different supplies.",
  },
}

export function catalogPage(
  section: Section,
  handle?: string | null
): CatalogPage | undefined {
  if (!handle) return
  return pages[`${section}/${handle}`]
}

export function productName(product: {
  handle?: string | null
  title?: string | null
}) {
  return catalogPage("products", product.handle)?.heading ?? product.title ?? ""
}
