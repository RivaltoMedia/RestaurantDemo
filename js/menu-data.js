/*
  Ember & Oak: menu data. The single source for every page, the cart and checkout.

  Item fields
    id           unique and stable (the cart stores it)
    name, category, description
    price        base price in integer cents
    image, alt   photo in images/menu/ and its description
    available    false shows "Sold out today" and blocks ordering
    dietary      codes from DIETARY below (sample data, not verified by a dietitian)
    tags         extra search words (ingredients)
    groups       ids of option groups from GROUPS below, shown in this order

  Group fields
    type         "single" (pick one) or "multi" (pick any)
    required     a "single" group with required: true must be chosen before adding
    default      option id preselected for a "single" group (optional)
    max          most options for a "multi" group (optional)
    options      { id, label, price (cents, optional) }

  A real restaurant would generate this file from its POS or ordering provider.
*/
window.EO = window.EO || {};

EO.DIETARY = {
  v: { label: "Vegetarian", short: "V" },
  vg: { label: "Vegan", short: "VG" },
  gf: { label: "Gluten-free", short: "GF" }
};

EO.CATEGORIES = [
  { id: "starters", name: "Starters" },
  { id: "burgers", name: "Burgers & Sandwiches" },
  { id: "mains", name: "Main Courses" },
  { id: "salads", name: "Salads" },
  { id: "sides", name: "Sides" },
  { id: "desserts", name: "Desserts" },
  { id: "drinks", name: "Drinks" }
];

EO.GROUPS = {
  burgerTemp: {
    label: "Cooking preference", type: "single", required: true,
    options: [
      { id: "mr", label: "Medium rare" }, { id: "m", label: "Medium" },
      { id: "mw", label: "Medium well" }, { id: "wd", label: "Well done" }
    ]
  },
  steakTemp: {
    label: "Cooking temperature", type: "single", required: true,
    options: [
      { id: "r", label: "Rare" }, { id: "mr", label: "Medium rare" }, { id: "m", label: "Medium" },
      { id: "mw", label: "Medium well" }, { id: "wd", label: "Well done" }
    ]
  },
  burgerHold: {
    label: "Leave off", type: "multi",
    options: [
      { id: "onion", label: "No onions" }, { id: "tomato", label: "No tomato" },
      { id: "lettuce", label: "No lettuce" }, { id: "pickle", label: "No pickles" }
    ]
  },
  burgerAdd: {
    label: "Add-ons", type: "multi",
    options: [
      { id: "bacon", label: "Add bacon", price: 300 }, { id: "cheese", label: "Add cheese", price: 200 },
      { id: "patty", label: "Extra patty", price: 500 }, { id: "avocado", label: "Add avocado", price: 250 },
      { id: "egg", label: "Add a fried egg", price: 200 }
    ]
  },
  sandwichAdd: {
    label: "Add-ons", type: "multi",
    options: [
      { id: "bacon", label: "Add bacon", price: 300 }, { id: "cheese", label: "Add cheese", price: 200 },
      { id: "avocado", label: "Add avocado", price: 250 }
    ]
  },
  chickenStyle: {
    label: "Style", type: "single", required: true,
    options: [
      { id: "classic", label: "Classic buttermilk" }, { id: "hot", label: "Hot honey and chili" }
    ]
  },
  side: {
    label: "Side", type: "single", required: true,
    options: [
      { id: "fries", label: "Parmesan fries" }, { id: "salad", label: "Little green salad" },
      { id: "veg", label: "Roasted vegetables" }, { id: "mac", label: "Mac & cheese", price: 200 }
    ]
  },
  plateSide: {
    label: "Side", type: "single", required: true,
    options: [
      { id: "fingerling", label: "Roasted fingerling potatoes" }, { id: "mash", label: "Garlic mashed potatoes" },
      { id: "veg", label: "Roasted vegetables" }, { id: "fries", label: "Parmesan fries" }
    ]
  },
  steakSauce: {
    label: "Sauce", type: "single", default: "none",
    options: [
      { id: "none", label: "Herb butter only" }, { id: "chimi", label: "Chimichurri", price: 200 },
      { id: "pepper", label: "Green peppercorn sauce", price: 200 }, { id: "bearnaise", label: "Bearnaise", price: 250 }
    ]
  },
  wingSauce: {
    label: "Sauce", type: "single", required: true,
    options: [
      { id: "bbq", label: "Smoky barbecue" }, { id: "buffalo", label: "Classic buffalo" },
      { id: "honey", label: "Honey garlic" }, { id: "dry", label: "Oak-smoked dry rub" }
    ]
  },
  wingDip: {
    label: "Dip", type: "single", default: "ranch",
    options: [
      { id: "ranch", label: "House ranch" }, { id: "blue", label: "Blue cheese" },
      { id: "extra", label: "Both dips", price: 100 }
    ]
  },
  breadExtra: {
    label: "Extras", type: "multi",
    options: [{ id: "bread", label: "Extra grilled sourdough", price: 200 }]
  },
  dipExtra: {
    label: "Extras", type: "multi",
    options: [{ id: "chips", label: "Extra tortilla chips", price: 200 }, { id: "gfchips", label: "Swap chips for crudites" }]
  },
  addProtein: {
    label: "Add protein", type: "single", default: "none",
    options: [
      { id: "none", label: "No protein" }, { id: "chicken", label: "Grilled chicken", price: 600 },
      { id: "salmon", label: "Salmon", price: 900 }, { id: "shrimp", label: "Grilled shrimp", price: 800 }
    ]
  },
  saladDressing: {
    label: "Dressing", type: "single", required: true,
    options: [
      { id: "cider", label: "Apple cider vinaigrette" }, { id: "balsamic", label: "Balsamic" },
      { id: "ranch", label: "House ranch" }, { id: "bluecheese", label: "Blue cheese" }
    ]
  },
  saladPrefs: {
    label: "Preferences", type: "multi",
    options: [{ id: "side", label: "Dressing on the side" }, { id: "nocrouton", label: "No croutons" }]
  },
  cobbHold: {
    label: "Preferences", type: "multi",
    options: [
      { id: "side", label: "Dressing on the side" }, { id: "nobacon", label: "No bacon" },
      { id: "noegg", label: "No egg" }, { id: "noblue", label: "No blue cheese" }
    ]
  },
  pizzaAdd: {
    label: "Toppings", type: "multi", max: 4,
    options: [
      { id: "cheese", label: "Extra mozzarella", price: 200 }, { id: "mushroom", label: "Roasted mushrooms", price: 200 },
      { id: "pepperoni", label: "Smoked pepperoni", price: 300 }, { id: "sausage", label: "Fennel sausage", price: 300 },
      { id: "jalapeno", label: "Pickled jalapenos", price: 100 }, { id: "honey", label: "Hot honey drizzle", price: 150 }
    ]
  },
  pizzaCrust: {
    label: "Crust", type: "single", default: "classic",
    options: [{ id: "classic", label: "Classic wood-fired" }, { id: "gf", label: "Gluten-free crust", price: 300 }]
  },
  friesAdd: {
    label: "Extras", type: "multi",
    options: [{ id: "aioli", label: "Garlic aioli", price: 100 }, { id: "truffle", label: "Truffle oil", price: 200 }]
  },
  macAdd: {
    label: "Add-ons", type: "multi",
    options: [{ id: "bacon", label: "Add bacon", price: 300 }, { id: "jalapeno", label: "Add jalapenos", price: 100 }]
  },
  dessertAdd: {
    label: "Add-ons", type: "multi",
    options: [{ id: "scoop", label: "Scoop of vanilla bean ice cream", price: 300 }]
  },
  dessertAddCaramel: {
    label: "Add-ons", type: "multi",
    options: [
      { id: "scoop", label: "Extra scoop of ice cream", price: 300 },
      { id: "caramel", label: "Salted caramel", price: 150 }
    ]
  },
  drinkSize: {
    label: "Size", type: "single", default: "reg",
    options: [{ id: "reg", label: "Regular (16 oz)" }, { id: "lg", label: "Large (24 oz)", price: 150 }]
  },
  ice: {
    label: "Ice", type: "single", default: "reg",
    options: [{ id: "reg", label: "Regular ice" }, { id: "light", label: "Light ice" }, { id: "none", label: "No ice" }]
  },
  teaSweet: {
    label: "Sweetness", type: "single", default: "un",
    options: [{ id: "un", label: "Unsweetened" }, { id: "sweet", label: "Sweetened" }]
  },
  soda: {
    label: "Flavor", type: "single", required: true,
    options: [
      { id: "cola", label: "Cola" }, { id: "diet", label: "Diet cola" }, { id: "lemonlime", label: "Lemon-lime" },
      { id: "rootbeer", label: "Root beer" }, { id: "ginger", label: "Ginger ale" }
    ]
  },
  coffeeAdd: {
    label: "Add-ons", type: "multi",
    options: [
      { id: "cream", label: "Splash of cream" }, { id: "oat", label: "Oat milk", price: 75 },
      { id: "vanilla", label: "Vanilla syrup", price: 75 }, { id: "sugar", label: "Raw sugar" }
    ]
  }
};

EO.MENU = [
  // Starters
  { id: "whipped-ricotta", category: "starters", name: "Whipped Ricotta & Sourdough", price: 1200,
    description: "Whipped ricotta with wildflower honey, olive oil and cracked pepper, served with grilled sourdough.",
    image: "whipped-ricotta", alt: "A bowl of whipped ricotta with honey and olive oil beside slices of grilled sourdough",
    available: true, dietary: ["v"], tags: ["cheese", "bread", "honey"], groups: ["breadExtra"] },
  { id: "brussels-sprouts", category: "starters", name: "Wood-Fired Brussels Sprouts", price: 1100,
    description: "Charred in the oven, finished with aged balsamic and shaved parmesan.",
    image: "brussels-sprouts", alt: "Charred Brussels sprouts with balsamic glaze and parmesan in a cast iron skillet",
    available: true, dietary: ["v", "gf"], tags: ["vegetables", "parmesan", "balsamic"], groups: [] },
  { id: "chicken-wings", category: "starters", name: "Crispy Chicken Wings", price: 1400,
    description: "Eight wings, smoked then crisped, tossed in your choice of sauce. With celery and a dip.",
    image: "chicken-wings", alt: "Crispy chicken wings glazed in barbecue sauce with celery sticks and ranch",
    available: true, dietary: [], tags: ["chicken", "bbq", "buffalo", "spicy"], groups: ["wingSauce", "wingDip"] },
  { id: "mushroom-toast", category: "starters", name: "Wild Mushroom Toast", price: 1400,
    description: "Thick-cut sourdough, garlicky wild mushrooms, thyme and soft herb cheese.",
    image: "mushroom-toast", alt: "Toasted sourdough topped with sauteed wild mushrooms and thyme",
    available: true, dietary: ["v"], tags: ["mushroom", "bread", "cheese"], groups: [] },
  { id: "spinach-dip", category: "starters", name: "Spinach & Artichoke Dip", price: 1300,
    description: "Baked in cast iron until bubbling, with a golden cheese crust and warm tortilla chips.",
    image: "spinach-dip", alt: "Bubbling spinach and artichoke dip in a small skillet with tortilla chips",
    available: true, dietary: ["v"], tags: ["cheese", "spinach", "artichoke", "chips"], groups: ["dipExtra"] },

  // Burgers & Sandwiches
  { id: "ember-oak-burger", category: "burgers", name: "Ember & Oak Burger", price: 1900,
    description: "Two-week dry-aged beef, white cheddar, butter lettuce, tomato, pickles and house sauce on a toasted brioche bun.",
    image: "ember-oak-burger", alt: "A cheeseburger with white cheddar, lettuce, tomato and pickles on a brioche bun",
    available: true, dietary: [], tags: ["beef", "cheese", "brioche"], popular: true,
    groups: ["burgerTemp", "burgerHold", "burgerAdd", "side"] },
  { id: "bacon-cheddar-burger", category: "burgers", name: "Bacon Cheddar Burger", price: 2100,
    description: "Thick-cut applewood bacon, sharp cheddar, caramelized onions and smoky aioli.",
    image: "bacon-cheddar-burger", alt: "A burger with crispy bacon and melted cheddar on a brioche bun",
    available: true, dietary: [], tags: ["beef", "bacon", "cheese", "onion"],
    groups: ["burgerTemp", "burgerHold", "burgerAdd", "side"] },
  { id: "crispy-chicken-sandwich", category: "burgers", name: "Crispy Chicken Sandwich", price: 1700,
    description: "Buttermilk-fried chicken thigh, pickles and cabbage slaw on a toasted brioche bun.",
    image: "crispy-chicken-sandwich", alt: "A crispy fried chicken sandwich with pickles and slaw",
    available: true, dietary: [], tags: ["chicken", "fried", "spicy", "slaw"],
    groups: ["chickenStyle", "sandwichAdd", "side"] },
  { id: "brisket-sandwich", category: "burgers", name: "Smoked Brisket Sandwich", price: 2100,
    description: "Oak-smoked brisket, pickled red onion and house barbecue sauce on a toasted roll. Smoked daily until it runs out.",
    image: "brisket-sandwich", alt: "A smoked brisket sandwich with pickled red onions and barbecue sauce",
    available: false, dietary: [], tags: ["beef", "bbq", "smoked"], groups: ["sandwichAdd", "side"] },
  { id: "grilled-vegetable-sandwich", category: "burgers", name: "Grilled Vegetable Sandwich", price: 1600,
    description: "Grilled zucchini, eggplant and roasted peppers with arugula and whipped goat cheese on toasted country bread.",
    image: "grilled-vegetable-sandwich", alt: "A grilled vegetable sandwich with zucchini, eggplant and peppers on toasted bread",
    available: true, dietary: ["v"], tags: ["vegetables", "goat cheese", "zucchini", "eggplant"],
    groups: ["sandwichAdd", "side"] },

  // Main Courses
  { id: "oak-grilled-ribeye", category: "mains", name: "Oak-Grilled Ribeye", price: 3800,
    description: "A 14 oz ribeye cooked over oak, with herb butter and your choice of side.",
    image: "oak-grilled-ribeye", alt: "Sliced medium rare ribeye steak with herb butter and roasted potatoes",
    available: true, dietary: ["gf"], tags: ["beef", "steak"], groups: ["steakTemp", "plateSide", "steakSauce"] },
  { id: "herb-roasted-chicken", category: "mains", name: "Herb-Roasted Chicken", price: 2600,
    description: "Half a chicken roasted with rosemary and lemon, served with pan jus and your choice of side.",
    image: "herb-roasted-chicken", alt: "Herb-roasted half chicken with golden skin and roasted carrots",
    available: true, dietary: ["gf"], tags: ["chicken", "rosemary", "lemon"], groups: ["plateSide"] },
  { id: "mushroom-risotto", category: "mains", name: "Wild Mushroom Risotto", price: 2400,
    description: "Slow-stirred arborio rice, roasted wild mushrooms, parmesan and fresh thyme.",
    image: "mushroom-risotto", alt: "Creamy wild mushroom risotto with parmesan shavings in a shallow bowl",
    available: true, dietary: ["v", "gf"], tags: ["mushroom", "rice", "parmesan"], groups: ["addProtein"] },
  { id: "pan-seared-salmon", category: "mains", name: "Pan-Seared Salmon", price: 2900,
    description: "Crisp-skinned salmon over lemon herb butter with grilled asparagus.",
    image: "pan-seared-salmon", alt: "Pan-seared salmon fillet with crispy skin and grilled asparagus",
    available: true, dietary: ["gf"], tags: ["fish", "seafood", "asparagus", "lemon"], groups: [] },
  { id: "braised-short-ribs", category: "mains", name: "Braised Short Ribs", price: 3200,
    description: "Red wine braised beef short ribs with glazed carrots and a rich pan sauce.",
    image: "braised-short-ribs", alt: "Braised short ribs in glossy red wine sauce with glazed carrots",
    available: true, dietary: [], tags: ["beef", "potatoes", "carrots"], popular: true, groups: [] },
  { id: "margherita-pizza", category: "mains", name: "Wood-Fired Margherita Pizza", price: 1800,
    description: "San Marzano tomato, fresh mozzarella, basil and olive oil, blistered in the oak oven.",
    image: "margherita-pizza", alt: "A wood-fired margherita pizza with fresh mozzarella and basil",
    available: true, dietary: ["v"], tags: ["pizza", "cheese", "tomato", "basil"], popular: true,
    groups: ["pizzaCrust", "pizzaAdd"] },
  { id: "pepperoni-pizza", category: "mains", name: "Smoked Pepperoni Pizza", price: 2100,
    description: "House tomato sauce, mozzarella and crisp, cupped smoked pepperoni.",
    image: "pepperoni-pizza", alt: "A wood-fired pepperoni pizza with crisp cupped pepperoni",
    available: true, dietary: [], tags: ["pizza", "pepperoni", "cheese"], groups: ["pizzaCrust", "pizzaAdd"] },

  // Salads
  { id: "classic-caesar", category: "salads", name: "Classic Caesar", price: 1300,
    description: "Crisp romaine, garlic croutons, shaved parmesan and our anchovy Caesar dressing.",
    image: "classic-caesar", alt: "A classic Caesar salad with croutons and shaved parmesan",
    available: true, dietary: [], tags: ["romaine", "parmesan", "anchovy"], groups: ["addProtein", "saladPrefs"] },
  { id: "harvest-salad", category: "salads", name: "Seasonal Harvest Salad", price: 1500,
    description: "Mixed greens, roasted squash, crisp apple, candied pecans and goat cheese.",
    image: "harvest-salad", alt: "A harvest salad with roasted squash, apple slices, pecans and goat cheese",
    available: true, dietary: ["v", "gf"], tags: ["squash", "apple", "pecans", "nuts", "goat cheese"],
    groups: ["saladDressing", "addProtein"] },
  { id: "chicken-cobb", category: "salads", name: "Grilled Chicken Cobb", price: 1800,
    description: "Grilled chicken, bacon, avocado, egg, tomato and blue cheese over chopped romaine with ranch.",
    image: "chicken-cobb", alt: "A Cobb salad with rows of grilled chicken, bacon, avocado, egg and tomato",
    available: true, dietary: ["gf"], tags: ["chicken", "bacon", "avocado", "egg"], groups: ["cobbHold"] },

  // Sides
  { id: "parmesan-fries", category: "sides", name: "Parmesan Fries", price: 700,
    description: "Hand-cut fries, parmesan, parsley and sea salt.",
    image: "parmesan-fries", alt: "A bowl of fries topped with grated parmesan and parsley",
    available: true, dietary: ["v"], tags: ["potato", "fries"], groups: ["friesAdd"] },
  { id: "garlic-mash", category: "sides", name: "Garlic Mashed Potatoes", price: 700,
    description: "Yukon golds whipped with roasted garlic, butter and chives.",
    image: "garlic-mash", alt: "Creamy mashed potatoes with melted butter and chives",
    available: true, dietary: ["v", "gf"], tags: ["potato"], groups: [] },
  { id: "roasted-vegetables", category: "sides", name: "Roasted Seasonal Vegetables", price: 800,
    description: "Whatever the farm sends this week, roasted in the wood oven with herbs and olive oil.",
    image: "roasted-vegetables", alt: "A bowl of roasted carrots, broccolini and squash",
    available: true, dietary: ["vg", "gf"], tags: ["vegetables", "carrots", "squash"], groups: [] },
  { id: "mac-and-cheese", category: "sides", name: "House Mac & Cheese", price: 900,
    description: "Three-cheese sauce and a toasted breadcrumb crust, baked in cast iron.",
    image: "mac-and-cheese", alt: "Baked macaroni and cheese with a golden crust in a cast iron skillet",
    available: true, dietary: ["v"], tags: ["cheese", "pasta"], groups: ["macAdd"] },

  // Desserts
  { id: "apple-crumble", category: "desserts", name: "Warm Apple Crumble", price: 1000,
    description: "Baked apples under a brown butter oat crumble, with vanilla bean ice cream.",
    image: "apple-crumble", alt: "Warm apple crumble topped with a scoop of vanilla ice cream",
    available: true, dietary: ["v"], tags: ["apple", "ice cream", "oats"], groups: ["dessertAddCaramel"] },
  { id: "pot-de-creme", category: "desserts", name: "Dark Chocolate Pot de Creme", price: 1100,
    description: "Silky dark chocolate custard with whipped cream and a dusting of cocoa.",
    image: "pot-de-creme", alt: "Dark chocolate custard in a small cup topped with whipped cream and cocoa",
    available: true, dietary: ["v", "gf"], tags: ["chocolate", "custard"], groups: [] },
  { id: "seasonal-cheesecake", category: "desserts", name: "Seasonal Cheesecake", price: 1000,
    description: "New York style cheesecake with this season's fruit compote. Currently mixed berry.",
    image: "seasonal-cheesecake", alt: "A slice of cheesecake topped with mixed berry compote",
    available: true, dietary: ["v"], tags: ["berries", "cheesecake"], groups: [] },
  { id: "skillet-cookie", category: "desserts", name: "Warm Chocolate Chip Skillet Cookie", price: 1200,
    description: "Baked to order in cast iron, crisp edges and a soft middle, with a scoop of vanilla ice cream.",
    image: "skillet-cookie", alt: "A chocolate chip cookie in a cast iron skillet with scoops of vanilla ice cream",
    available: true, dietary: ["v"], tags: ["chocolate", "cookie", "ice cream"], popular: true,
    groups: ["dessertAddCaramel"] },

  // Drinks
  { id: "house-lemonade", category: "drinks", name: "House Lemonade", price: 500,
    description: "Squeezed every morning, just sweet enough.",
    image: "house-lemonade", alt: "A tall glass of lemonade with ice, lemon slices and mint",
    available: true, dietary: ["vg", "gf"], tags: ["lemon"], groups: ["drinkSize", "ice"] },
  { id: "strawberry-lemonade", category: "drinks", name: "Strawberry Lemonade", price: 600,
    description: "Our house lemonade with fresh strawberry puree.",
    image: "strawberry-lemonade", alt: "A glass of pink strawberry lemonade with ice and strawberries",
    available: true, dietary: ["vg", "gf"], tags: ["lemon", "strawberry"], groups: ["drinkSize", "ice"] },
  { id: "iced-tea", category: "drinks", name: "Freshly Brewed Iced Tea", price: 400,
    description: "Black tea brewed in-house throughout the day. Free refills when dining in.",
    image: "iced-tea", alt: "A glass of iced tea with a lemon wedge",
    available: true, dietary: ["vg", "gf"], tags: ["tea"], groups: ["teaSweet", "drinkSize", "ice"] },
  { id: "soft-drinks", category: "drinks", name: "Soft Drinks", price: 300,
    description: "Cola, diet cola, lemon-lime, root beer or ginger ale.",
    image: "soft-drinks", alt: "A glass of cola with ice and a paper straw",
    available: true, dietary: ["vg", "gf"], tags: ["soda", "pop", "cola"], groups: ["soda", "drinkSize", "ice"] },
  { id: "sparkling-water", category: "drinks", name: "Sparkling Water", price: 400,
    description: "Chilled sparkling mineral water with a wedge of lime.",
    image: "sparkling-water", alt: "A glass of sparkling water with ice and lime",
    available: true, dietary: ["vg", "gf"], tags: ["water", "soda water"], groups: ["ice"] },
  { id: "house-coffee", category: "drinks", name: "House Coffee", price: 400,
    description: "A medium roast from a Colorado roaster, brewed fresh.",
    image: "house-coffee", alt: "A ceramic mug of black coffee on a saucer",
    available: true, dietary: ["vg", "gf"], tags: ["coffee", "hot"], groups: ["coffeeAdd"] },
  { id: "cold-brew", category: "drinks", name: "Cold Brew", price: 500,
    description: "Steeped for 18 hours, served over ice with a cap of sweet cream. Smooth and low in acidity.",
    image: "cold-brew", alt: "A tall glass of iced cold brew coffee topped with sweet cream",
    available: true, dietary: ["v", "gf"], tags: ["coffee", "iced"], groups: ["drinkSize", "ice", "coffeeAdd"] }
];

// Dishes shown under "Customer Favorites" on the home page, in order.
EO.FAVORITES = ["ember-oak-burger", "margherita-pizza", "braised-short-ribs", "brussels-sprouts", "skillet-cookie"];
