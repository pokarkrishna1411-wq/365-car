// config.js - Centralized configuration for 365 Cars
const DEFAULT_CONFIG = {
    // Theme Colors
    themeAccent: "#e84118",
    
    // Website Text Assets
    siteTitle: "365 Cars Service",
    heroTitle: "Premium Car <span class='text-accent'>Service</span> You Can Trust",
    heroSubtitle: "Expert maintenance for Honda, Maruti Suzuki, Hyundai, Nissan & Ford — all under one roof in Surat.",
    
    // Offer Details
    offerOldPrice: "₹5,499",
    offerNewPrice: "2,999",
    offerDescription: "Get a comprehensive car service covering 15+ checkups, replacements, and maintenance items.",
    
    // Contact Information
    contactPhone1: "95124 37375",
    contactPhone2: "95124 37376",
    contactPhone3: "95124 37378",
    contactAddress1: "Madhuram Circle, Dindoli",
    contactAddress2: "Surat – 394210",
    
    // Media Links
    logoUrl: "assets/logo.jpeg",
    heroImageUrl: "assets/hero-bg.png",
    
    // Dynamic Offer Items
    offerItems: [
        "Complete General Service",
        "Engine Oil (3.5 lt)",
        "Oil Filter Replacement",
        "Coolant (1 lt)",
        "Car Polishing & Vacuuming",
        "Car Washing",
        "AC Checkup"
    ],
    
    // Additional Descriptions (managed from Admin)
    extraDescriptions: [],
    
    // Google Apps Script endpoint (User needs to add their deployed Web App URL here via Admin Panel)
    googleSheetAppUrl: "" 
};

// Function to fetch the active configuration
function getAppConfig() {
    // 1. Try to load from localStorage first (modified via Admin Panel)
    const storedConfig = localStorage.getItem('365Cars_Config');
    if (storedConfig) {
        try {
            return { ...DEFAULT_CONFIG, ...JSON.parse(storedConfig) };
        } catch(e) {
            console.error("Config parsed error", e);
        }
    }
    
    // 2. Fallback to default
    return DEFAULT_CONFIG;
}

// Global attach
window.AppConfig = getAppConfig();
