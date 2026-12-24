"""Made-up companies and people."""

from app.sample_data.shapes import Company, Log, Person
from app.tables import ActivityType

NOTE, CALL, EMAIL = ActivityType.NOTE, ActivityType.CALL, ActivityType.EMAIL

KESTREL = "Kestrel Logistics"
JUNIPER = "Juniper Health"
SUMMIT = "Summit Cycle Co"
FENNEL = "Fennel Street Bakery"
ALDER = "Alder Legal"
SOLWAY = "Solway Energy"
BRIGHTWATER = "Brightwater Hotels"
RIDGEWAY = "Ridgeway Schools"
MARLOW = "Marlow Dental Group"
OAKLINE = "Oakline Construction"
BLUEFIN = "Bluefin Foods"
LANTERN = "Lantern Software"
COPPERFIELD = "Copperfield Books"
TESSERA = "Tessera Design"
WRENFIELD = "Wrenfield Garden Centers"

COMPANIES = (
    Company(KESTREL, "Logistics", "(312) 555-01", "Three warehouses. Ines signs off the budget."),
    Company(JUNIPER, "Healthcare", "(617) 555-01", "Eight clinics. Needs a security review first."),
    Company(SUMMIT, "Retail", "(303) 555-01"),
    Company(FENNEL, "Food and drink", "(503) 555-01", "Best time to call is after 2 pm."),
    Company(ALDER, "Legal", "(212) 555-01"),
    Company(SOLWAY, "Energy", "(512) 555-01", "Purchase orders over $50,000 go to their board."),
    Company(BRIGHTWATER, "Hospitality", "(305) 555-01", "Six hotels, and two more on the way."),
    Company(RIDGEWAY, "Education", "(614) 555-01", "Buys around the school year."),
    Company(MARLOW, "Healthcare", "(619) 555-01"),
    Company(OAKLINE, "Construction", "(602) 555-01", "Site visits need a day's notice."),
    Company(BLUEFIN, "Food and drink", "(206) 555-01", "Pays within two weeks, every time."),
    Company(LANTERN, "Software", "(415) 555-01"),
    Company(COPPERFIELD, "Retail", "(215) 555-01", "Four shops. Nora likes to see samples."),
    Company(TESSERA, "Design", "(718) 555-01"),
    Company(WRENFIELD, "Retail", "(919) 555-01", "Quiet in winter, so a good time for projects."),
)

PEOPLE = (
    Person("Ines Calloway", "Operations director", KESTREL),
    Person("Marcus Bell", "Warehouse manager", KESTREL),
    Person("Dana Whitlock", "Finance lead", KESTREL),
    Person("Theo Lindqvist", "Head of IT", JUNIPER),
    Person(
        "Priya Raman",
        "Practice manager",
        JUNIPER,
        log=(
            Log(20, EMAIL, "Theo introduced us. She runs the two newest clinics."),
            Log(6, EMAIL, "Introduce her to the support team", due=14),
        ),
    ),
    Person("Jonah Pike", "Owner", SUMMIT),
    Person("Carla Mendes", "Store manager", SUMMIT, has_phone=False),
    Person("Rosa Delgado", "Owner", FENNEL),
    Person("Will Ashby", "Shop manager", FENNEL),
    Person("Miriam Stone", "Managing partner", ALDER),
    Person("Felix Grant", "Office manager", ALDER),
    Person("Anneke Visser", "Project lead", SOLWAY),
    Person("Kwame Mensah", "Procurement manager", SOLWAY),
    Person(
        "Tomas Okafor",
        "Site engineer",
        SOLWAY,
        log=(
            Log(11, NOTE, "Met at the energy trade show. Interested in remote monitoring."),
            Log(3, EMAIL, "Send two case studies", due=7),
        ),
    ),
    Person("Louise Tran", "General manager", BRIGHTWATER),
    Person("Omar Haddad", "Head of guest services", BRIGHTWATER),
    Person("Beth Carver", "Events manager", BRIGHTWATER),
    Person("Grace Holloway", "Business manager", RIDGEWAY),
    Person(
        "Nikhil Shah",
        "IT coordinator",
        RIDGEWAY,
        has_phone=False,
        log=(Log(33, CALL, "Asked how the displays are holding up. No problems so far."),),
    ),
    Person("Paula Jensen", "Principal", RIDGEWAY),
    Person("Helena Marsh", "Practice owner", MARLOW),
    Person("Sean Doyle", "Operations manager", MARLOW),
    Person("Victor Ramos", "Site director", OAKLINE),
    Person("Amy Thornton", "Safety manager", OAKLINE),
    Person("Leo Novak", "Buyer", OAKLINE, has_phone=False),
    Person("Yuki Tanaka", "Plant manager", BLUEFIN),
    Person("Darren Cole", "Supply chain lead", BLUEFIN),
    Person("Simone Adler", "Quality manager", BLUEFIN),
    Person("Ravi Kapoor", "Chief operating officer", LANTERN),
    Person("Ella Brandt", "Support lead", LANTERN),
    Person("Nora Whitfield", "Owner", COPPERFIELD),
    Person("Hugo Lambert", "Marketing manager", COPPERFIELD),
    Person("Camille Roy", "Studio director", TESSERA),
    Person("Ben Okoro", "Project manager", TESSERA),
    Person("Ian Fairbanks", "Regional manager", WRENFIELD),
    Person("Tess Monroe", "Buyer", WRENFIELD),
    Person("Odette Vance", "Event organizer"),
    Person(
        "Samuel Reyes",
        "Consultant",
        log=(
            Log(48, CALL, "Works with small clinics and may send some our way."),
            Log(16, EMAIL, "Sent him our price list to pass on.", done_after=5),
        ),
    ),
    Person("Freya Lund", "Photographer", has_phone=False),
    Person("Gordon Hale", "Property developer"),
)
