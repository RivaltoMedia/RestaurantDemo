/*
  Ember & Oak: restaurant settings.
  Everything a real restaurant would change lives here: name, contact details,
  hours, and the illustrative pickup and delivery values used by the demo checkout.
  All money is in integer cents. All of these values are fictional.
*/
window.EO = window.EO || {};

EO.CONFIG = {
  demo: true, // shows the fictional-restaurant notices. A live site sets this to false.

  name: "Ember & Oak",
  tagline: "Wood-fired American kitchen",
  phone: "(555) 555-5555",
  phoneHref: "+15555555555",
  email: "hello@emberandoak.example",
  address: {
    street: "1208 Hearthstone Avenue",
    city: "Millbrook",
    region: "CO",
    note: "Fictional address for this demo"
  },

  // 0 = Sunday. Times are 24-hour "HH:MM", in the visitor's local time for the demo.
  hours: [
    { day: 0, open: "11:00", close: "20:00" },
    { day: 1, open: "11:00", close: "21:00" },
    { day: 2, open: "11:00", close: "21:00" },
    { day: 3, open: "11:00", close: "21:00" },
    { day: 4, open: "11:00", close: "21:00" },
    { day: 5, open: "11:00", close: "22:00" },
    { day: 6, open: "11:00", close: "22:00" }
  ],

  // Illustrative ordering values. Replace with the restaurant's real settings
  // (or read them from the ordering provider) before going live.
  ordering: {
    taxRate: 0.0825,            // illustrative estimated sales tax
    tipOptions: [0, 0.15, 0.18, 0.20],
    defaultTip: 0.18,
    pickup: {
      prepMinutes: 20,          // ASAP pickup estimate
      slotMinutes: 15,          // spacing of scheduled times
      lastOrderBeforeClose: 15  // minutes before closing
    },
    delivery: {
      feeCents: 499,
      minimumCents: 2000,
      etaMin: 35,
      etaMax: 50,
      radiusMiles: 5
    }
  }
};
