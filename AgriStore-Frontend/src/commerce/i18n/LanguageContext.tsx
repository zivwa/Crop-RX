import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Language = "en" | "hi";
const hindi: Record<string, string> = {
  "Better crops. Healthier tomorrow.": "बेहतर फसलें। स्वस्थ कल।",
  Wishlist: "पसंदीदा",
  Cart: "कार्ट",
  Account: "खाता",
  "Sign in": "साइन इन",
  Search: "खोजें",
  "Search the CropRx catalogue": "CropRx में खोजें",
  "Search fertilizers, crops, pests, nutrients...":
    "उर्वरक, फसलें, कीट, पोषक तत्व खोजें...",
  "Weather Report": "मौसम रिपोर्ट",
  "Set location": "स्थान चुनें",
  "5-day forecast": "5 दिन का पूर्वानुमान",
  "Indian city or 6-digit PIN code": "भारतीय शहर या 6 अंकों का पिन कोड",
  "e.g. Pune or 411001": "जैसे पुणे या 411001",
  "Show weather": "मौसम देखें",
  "Use my location": "मेरा स्थान इस्तेमाल करें",
  "Choose a location to see weather for your farm.":
    "अपने खेत का मौसम देखने के लिए स्थान चुनें।",
  "Your farm, your forecast": "आपका खेत, आपका पूर्वानुमान",
  "Weather unavailable": "मौसम उपलब्ध नहीं है",
  "Finding your location…": "आपका स्थान खोजा जा रहा है…",
  "Select the matching place": "सही स्थान चुनें",
  "Rain chance": "बारिश की संभावना",
  "Refresh forecast": "पूर्वानुमान फिर देखें",
  "Farming outlook": "खेती का पूर्वानुमान",
  "Try again": "फिर कोशिश करें",
  "Close weather report": "मौसम रिपोर्ट बंद करें",
  "Weather data: Open-Meteo": "मौसम डेटा: Open-Meteo",
  "Recent searches": "हाल की खोजें",
  Suggestions: "सुझाव",
  "Popular searches": "लोकप्रिय खोजें",
  "Clear recent searches": "हाल की खोजें हटाएँ",
  "Remove search": "खोज हटाएँ",
  "Loading suggestions": "सुझाव लोड हो रहे हैं",
  Retry: "फिर कोशिश करें",
  "Shop by category": "श्रेणी के अनुसार खरीदें",
  "Featured shopping": "चुनिंदा उत्पाद",
  "Shop now": "अभी खरीदें",
  Explore: "देखें",
  "View all": "सभी देखें",
  "Pest Control": "कीट नियंत्रण",
  "Shop by Crop": "फसल के अनुसार खरीदें",
  "All Crops": "सभी फसलें",
  "Crop Kit": "फसल किट",
  "View kits": "किट देखें",
  "Organic and Natural Farming Kit": "जैविक और प्राकृतिक खेती किट",
  "Nutrient Management": "पोषक तत्व प्रबंधन",
  "Find the right balance for healthy growth.":
    "स्वस्थ विकास के लिए सही पोषण खोजें।",
  "A thoughtful approach to soil and crop care.":
    "मिट्टी और फसल की देखभाल का प्राकृतिक तरीका।",
  "Today ends in": "आज समाप्त होने में",
  Loading: "लोड हो रहा है",
  "Nothing to show here yet.": "अभी यहाँ कुछ नहीं है।",
  Seeds: "बीज",
  Insecticides: "कीटनाशक",
  Fungicides: "फफूंदनाशक",
  Herbicides: "खरपतवारनाशक",
  "Growth Promoters": "विकास वर्धक",
  Nutrients: "पोषक तत्व",
  "N.P.K": "एन.पी.के.",
  "Deals of the Day": "आज के ऑफर",
  "Seasonal Demand Products": "मौसम के ज़रूरी उत्पाद",
  "Most Bought Products": "सबसे अधिक खरीदे गए उत्पाद",
  Cotton: "कपास",
  Chilli: "मिर्च",
  Onion: "प्याज़",
  Sunflower: "सूरजमुखी",
  Bajra: "बाजरा",
  Seedling: "अंकुर अवस्था",
  "Early vegetative": "प्रारंभिक वानस्पतिक अवस्था",
  "Vegetative growth": "वानस्पतिक विकास",
  Flowering: "फूल आना",
  "Fruit development": "फल विकास",
  Maturity: "परिपक्वता",
  "7 days": "7 दिन",
  "15 days": "15 दिन",
  "30 days": "30 दिन",
  "45 days": "45 दिन",
  "60 days": "60 दिन",
  "90 days": "90 दिन",
  Paddy: "धान",
  Groundnut: "मूंगफली",
  Sugarcane: "गन्ना",
  Wheat: "गेहूँ",
  Maize: "मक्का",
  Soybean: "सोयाबीन",
  Tomato: "टमाटर",
  Whitefly: "सफेद मक्खी",
  Bollworms: "गुलाबी सुंडी",
  Aphids: "माहू",
  Thrips: "थ्रिप्स",
  "Organic Manure": "जैविक खाद",
  "Nano Fertiliser": "नैनो उर्वरक",
  "Bio-Fertiliser": "जैव उर्वरक",
  "Natural Decoction": "प्राकृतिक काढ़ा",
  Store: "स्टोर",
  "N.P.K Store": "एन.पी.के. स्टोर",
  "Store Seeds": "बीज स्टोर",
  "Organic Store": "जैविक स्टोर",
  "Top Brands": "प्रमुख ब्रांड",
  "Growing better, together": "साथ मिलकर बेहतर विकास",
  "Authentic agricultural inputs • Images from the supplied client collection":
    "प्रामाणिक कृषि उत्पाद • ग्राहक द्वारा दिए गए चित्र",
  "Pan-India delivery planned": "पूरे भारत में डिलीवरी शीघ्र",
  "Farm essentials": "खेती के ज़रूरी उत्पाद",
  "Explore the CropRx collection": "CropRx संग्रह देखें",
  "Search products": "उत्पाद खोजें",
  Language: "भाषा",
  "Seed brands": "बीज ब्रांड",
  "Organic Farming": "जैविक खेती",
  "plant reference": "पौधे का संदर्भ चित्र",
  "Six plant growth stages from germination to harvest":
    "अंकुरण से कटाई तक पौधे के विकास के छह चरण",
  Products: "उत्पाद",
  Brands: "ब्रांड",
  Crops: "फसलें",
  All: "सभी",
  "Clear all filters": "सभी फ़िल्टर हटाएँ",
  "Growing together.": "साथ मिलकर आगे बढ़ें।",
  "Explore the right inputs for each season.":
    "हर मौसम के लिए सही कृषि उत्पाद देखें।",
  "Loading products…": "उत्पाद लोड हो रहे हैं…",
  "products are coming soon": "के उत्पाद जल्द उपलब्ध होंगे",
  View: "देखें",
  Save: "सहेजें",
  "In stock": "स्टॉक में",
  "Out of stock": "स्टॉक में नहीं",
  "MRP": "अधिकतम खुदरा मूल्य",
  "Save amount": "बचत",
  "Crop reference": "फसल संदर्भ",
  "Featured slides": "विशेष स्लाइड",
  "Featured agricultural product": "विशेष कृषि उत्पाद",
  "Category reference": "श्रेणी संदर्भ",
  "Right product - Expert Approved. Right crop - For Better Harvest. Right delivery - Direct to Your Farm. Trusted by lakhs of farmers.":
    "सही उत्पाद - विशेषज्ञों द्वारा अनुमोदित। सही फसल - बेहतर पैदावार। सही डिलीवरी - सीधे आपके खेत तक। लाखों किसानों का भरोसा।",
  "CropRx - Boosting yields across all field crops with Gromor Spray, Sponta and Acuspray":
    "CropRx - Gromor Spray, Sponta और Acuspray से सभी फसलों की पैदावार बढ़ाएँ।",
  "Explore Cotton pests": "कपास के कीट देखें",
  "Cotton pests": "कपास के कीट",
  "Cotton crop": "कपास की फसल",
  "Chilli crop": "मिर्च की फसल",
  "Paddy crop": "धान की फसल",
  "plant growth stages": "पौधे के विकास के चरण",
  "products shown • demo catalog": "उत्पाद • डेमो सूची",
  details: "विवरण",
  Crop: "फसल",
  "Farm essentials, thoughtfully presented. Built with the client's original image collection.":
    "खेती के ज़रूरी उत्पाद, ध्यान से प्रस्तुत। ग्राहक के मूल चित्र संग्रह से बनाया गया।",
  "Crop nutrition": "फसल पोषण",
  "All crops": "सभी फसलें",
  "Price on enquiry": "कीमत के लिए पूछताछ करें",
  "Frontend demonstration only": "केवल फ्रंटएंड प्रदर्शन",
  "Checkout is intentionally disabled until inventory, pricing, payment and backend services are integrated.":
    "स्टॉक, कीमत, भुगतान और बैकएंड सेवाएँ जुड़ने तक चेकआउट बंद है।",
  "Checkout coming soon": "चेकआउट सुविधा जल्द उपलब्ध होगी",
  "Checkout will be enabled after backend integration":
    "बैकएंड जुड़ने के बाद चेकआउट शुरू होगा",
  "Search seeds, brands and crop inputs...":
    "बीज, ब्रांड और कृषि उत्पाद खोजें...",
  "Product categories": "उत्पाद श्रेणियाँ",
  "Pest Control for your crops.": "आपकी फसलों के लिए कीट नियंत्रण।",
  "Trusted inputs": "विश्वसनीय कृषि उत्पाद",
  "Delivery planned": "डिलीवरी शीघ्र",
  "FARM FRESH": "ताज़ा कृषि उत्पाद",
  "Chilli pests": "मिर्च के कीट",
  "Paddy pests": "धान के कीट",
  "TRUSTED NAMES": "विश्वसनीय नाम",
  "Discover products from brands growers know.":
    "किसानों के भरोसेमंद ब्रांड के उत्पाद देखें।",
  "UNDERSTAND YOUR CROPS": "अपनी फसलों को समझें",
  "Nutrient management": "पोषक तत्व प्रबंधन",
  "Explore nutrition inputs for healthy crop growth.":
    "फसल के स्वस्थ विकास के लिए पोषण उत्पाद देखें।",
  "Recognise crop issues and explore related nutrition inputs.":
    "फसल की समस्याओं को पहचानें और उनसे जुड़े पोषण उत्पाद देखें।",
  "Crop health": "फसल का स्वास्थ्य",
  "Leaf care": "पत्तियों की देखभाल",
  "Plant growth": "पौधों का विकास",
  "Explore seed brands and find products for your next growing season.":
    "बीज ब्रांड और आने वाले मौसम के लिए उत्पाद देखें।",
  "Find seeds for your farm in one place.":
    "अपनी खेती के बीज एक ही जगह खोजें।",
  "No products are currently listed in this category.":
    "इस श्रेणी में अभी कोई उत्पाद सूचीबद्ध नहीं है।",
  "Store Seeds products are coming soon":
    "बीज स्टोर के उत्पाद जल्द उपलब्ध होंगे।",
  "Products are temporarily unavailable": "उत्पाद अभी उपलब्ध नहीं हैं।",
  "Products for this category are coming soon":
    "इस श्रेणी के उत्पाद जल्द उपलब्ध होंगे।",
  "CROP PROTECTION": "फसल सुरक्षा",
  "CROP REFERENCE": "फसल संदर्भ",
  "CURRENT STAGE": "वर्तमान चरण",
  "Pasted Image": "संदर्भ चित्र",
  "Reference image for the crop kit.": "फसल किट का संदर्भ चित्र।",
  "Symptoms to look out for": "ध्यान देने योग्य लक्षण",
  "Leaf spots": "पत्तियों पर धब्बे",
  "Stunted growth": "रुका हुआ विकास",
  "Leaf rolling": "पत्तियों का मुड़ना",
  "All farm essentials": "खेती के सभी ज़रूरी उत्पाद",
  "Discover original product photographs from the supplied CropRx collection.":
    "CropRx संग्रह के मूल उत्पाद चित्र देखें।",
  "Filter products": "उत्पाद फ़िल्टर करें",
  "Sort by": "क्रमबद्ध करें",
  "Featured": "विशेष उत्पाद",
  "Name A–Z": "नाम अ से ज्ञ",
  "Reverse order": "उल्टा क्रम",
  "Products for this category are coming soon.":
    "इस श्रेणी के उत्पाद जल्द उपलब्ध होंगे।",
  "The supplied ZIP does not include identifiable product packs for this exact category. We haven't substituted unrelated images.":
    "दिए गए संग्रह में इस श्रेणी के स्पष्ट उत्पाद चित्र नहीं हैं। इनके स्थान पर असंबंधित चित्र नहीं लगाए गए हैं।",
  "Browse available images": "उपलब्ध चित्र देखें",
  "Shopping bag": "खरीदारी का थैला",
  "Saved products": "सहेजे गए उत्पाद",
  "Your shopping bag": "आपका खरीदारी बैग",
  "Your bag is empty": "आपका बैग खाली है",
  "No saved products yet": "अभी कोई उत्पाद सहेजा नहीं गया",
  "Find products in our collection and add them here.":
    "हमारे संग्रह से उत्पाद चुनकर यहाँ जोड़ें।",
  "Explore products": "उत्पाद देखें",
  "Quick links": "त्वरित लिंक",
  "Our commitment": "हमारी प्रतिबद्धता",
  "Designed for farmers across India": "भारत के किसानों के लिए बनाया गया",
  "Transparent demo presentation": "पारदर्शी डेमो प्रस्तुति",
  "Fulfilment integration later": "ऑर्डर डिलीवरी सुविधा जल्द",
  "for your crops.": "आपकी फसलों के लिए",
  "CropRx service promise": "CropRx की सेवा का वादा",
  "Crop Kits": "फसल किट",
  "CROP CARE GUIDE": "फसल देखभाल मार्गदर्शिका",
  "growth stages": "विकास के चरण",
  stage: "चरण",
  "Select a crop and growth stage to explore crop care.":
    "फसल देखभाल देखने के लिए फसल और विकास का चरण चुनें।",
  "CROP KIT": "फसल किट",
  "Follow every stage of growth with a crop-focused kit for your farm.":
    "अपनी फसल किट के साथ विकास के हर चरण की देखभाल करें।",
  Continue: "आगे बढ़ें",
  "Explore crop care recommendations and suitable inputs for the crop at this stage.":
    "इस चरण के लिए फसल देखभाल की सलाह और उपयुक्त उत्पाद देखें।",
  "Explore pest / fungal control": "कीट और फफूंद नियंत्रण देखें",
  "AGRI ESSENTIALS COLLECTION": "कृषि के ज़रूरी उत्पाद",
  "Complete Crop Kit": "संपूर्ण फसल किट",
  "View all solution kits": "सभी समाधान किट देखें",
  "Click to explore the kit": "किट देखने के लिए क्लिक करें",
  "Your total protection from sowing to harvest!":
    "बुवाई से कटाई तक पूरी सुरक्षा!",
  "Protecting your crop at every single stage":
    "हर चरण में आपकी फसल की सुरक्षा",
  "Your cart": "आपका कार्ट",
  "Continue shopping": "खरीदारी जारी रखें",
  "Order summary": "ऑर्डर का सारांश",
  Delivery: "डिलीवरी",
  Included: "शामिल",
  Total: "कुल",
  "Proceed to checkout": "चेकआउट पर जाएँ",
  Checkout: "चेकआउट",
  "Delivery address": "डिलीवरी का पता",
  "Choose address": "पता चुनें",
  "Manage addresses": "पते प्रबंधित करें",
  Payment: "भुगतान",
  "Cash on delivery": "डिलीवरी पर नकद",
  "Pay when your order arrives": "ऑर्डर आने पर भुगतान करें",
  "Available after payment setup": "भुगतान सेवा शुरू होने पर उपलब्ध",
  "Credit or debit card": "क्रेडिट या डेबिट कार्ड",
  "Have a coupon?": "कूपन है?",
  "Enter coupon code": "कूपन कोड दर्ज करें",
  Apply: "लागू करें",
  "Review your items": "अपने उत्पाद जाँचें",
  Subtotal: "उपकुल",
  "Total to pay": "देय कुल राशि",
  "Place order": "ऑर्डर करें",
  "My profile": "मेरी प्रोफ़ाइल",
  "Personal information": "व्यक्तिगत जानकारी",
  "Full name": "पूरा नाम",
  Phone: "फ़ोन",
  "Save profile": "प्रोफ़ाइल सहेजें",
  "My orders": "मेरे ऑर्डर",
  "My addresses": "मेरे पते",
  Dashboard: "डैशबोर्ड",
  "Log out": "लॉग आउट",
  Categories: "श्रेणियाँ",
  "All products": "सभी उत्पाद",
  "About us": "हमारे बारे में",
  Contact: "संपर्क",
  Information: "जानकारी",
  Login: "लॉग इन",
  "Shop by crop": "फसल के अनुसार खरीदें",
  Items: "उत्पाद",
  "Final availability is confirmed at checkout.":
    "अंतिम उपलब्धता चेकआउट पर तय होगी।",
  "Log in to checkout": "चेकआउट के लिए लॉग इन करें",
  "Keep your contact details current for order updates and delivery.":
    "ऑर्डर और डिलीवरी की जानकारी पाने के लिए अपना संपर्क विवरण सही रखें।",
  "Saving…": "सहेजा जा रहा है…",
  "Apply coupon": "कूपन लागू करें",
  "Coupon code": "कूपन कोड",
  Coupon: "कूपन",
  "applied. You save": "लागू हुआ। आपकी बचत",
  "Your order details are reviewed before placement.":
    "ऑर्डर करने से पहले अपने विवरण जाँच लें।",
  Saved: "सहेजे गए",
  "All categories": "सभी श्रेणियाँ",
  "Browse all categories": "सभी श्रेणियाँ देखें",
  Home: "होम",
  "Shop all": "सभी उत्पाद",
  "Plant nutrition": "पौधों का पोषण",
  "Organic farming": "जैविक खेती",
  "Crop protection": "फसल सुरक्षा",
  "Shipping policy": "डिलीवरी नीति",
  "Return policy": "वापसी नीति",
  "Image credits": "चित्र श्रेय",
  "Protect your crops from damage. Click on your crop to find solutions for pests and diseases.":
    "फसल को नुकसान से बचाएँ। कीट और रोग के उपाय पाने के लिए अपनी फसल चुनें।",
  "Find your next farm essential.": "खेती के ज़रूरी उत्पाद खोजें।",
  "Every harvest starts here.": "हर फसल की शुरुआत यहाँ से होती है।",
  "Get set for the growing season.": "फसल के मौसम की तैयारी करें।",
  "Explore everyday farm essentials.": "रोज़मर्रा के कृषि उत्पाद देखें।",
  "Explore organic matter for soil care.":
    "मिट्टी की देखभाल के लिए जैविक खाद देखें।",
  "Discover nano plant-nutrition options.": "नैनो पोषण के विकल्प देखें।",
  "Explore beneficial living bacteria for crop care.":
    "फसल के लिए लाभकारी जीवाणु देखें।",
  "Discover traditional, plant-based crop care.":
    "पौधों से बने पारंपरिक उपाय देखें।",
  "Stage-wise solutions from sowing to harvest":
    "बुवाई से कटाई तक हर चरण के उपाय",
  "Browse catalogue; offer details coming soon.":
    "उत्पाद देखें; ऑफर की जानकारी जल्द आएगी।",
  "Sales rankings are not available yet.":
    "बिक्री की रैंकिंग अभी उपलब्ध नहीं है।",
  Boron: "बोरॉन",
  Magnesium: "मैग्नीशियम",
  Zinc: "जिंक",
  Calcium: "कैल्शियम",
  Iron: "लोहा",
  Sulphur: "सल्फर",
  "No suggestions yet. Press Enter to search the catalogue.":
    "अभी कोई सुझाव नहीं है। खोजने के लिए एंटर दबाएँ।",
  "Suggestions unavailable. You can still search the catalogue.":
    "सुझाव उपलब्ध नहीं हैं। आप फिर भी खोज सकते हैं।",
  "Recent searches are unavailable on this device.":
    "इस डिवाइस पर हाल की खोजें उपलब्ध नहीं हैं।",
  "Loading weather": "मौसम लोड हो रहा है",
  "Could not get your location. Enter a city or pincode instead.":
    "स्थान नहीं मिला। शहर या पिन कोड दर्ज करें।",
  "Location is unavailable in this browser. Enter a city or pincode.":
    "इस ब्राउज़र में स्थान उपलब्ध नहीं है। शहर या पिन कोड दर्ज करें।",
  "A city name or PIN can cover several places. Choose the city or nearest post office for a better local estimate.":
    "एक शहर या पिन कई स्थानों को दर्शा सकता है। सही शहर या निकटतम डाकघर चुनें।",
  "No location found. Try a nearby city.": "स्थान नहीं मिला। पास का शहर खोजें।",
  "Enter a valid 6-digit Indian PIN code.":
    "सही 6 अंकों का भारतीय पिन कोड दर्ज करें।",
  "Weather is unavailable. Check your connection and retry.":
    "मौसम उपलब्ध नहीं है। इंटरनेट जाँचें और फिर कोशिश करें।",
  "Featured offers": "चुनिंदा ऑफर",
  "Live products unavailable.": "उत्पाद अभी उपलब्ध नहीं हैं।",
  "Clear sky": "आसमान साफ",
  "Clear night": "रात साफ",
  "Mainly clear": "अधिकतर साफ",
  "Partly cloudy": "आंशिक बादल",
  Overcast: "बादल छाए हैं",
  Fog: "कोहरा",
  Drizzle: "फुहार",
  Rain: "बारिश",
  Snow: "बर्फबारी",
  "Rain showers": "बारिश की बौछार",
  Thunderstorm: "गरज के साथ बारिश",
  "Weather update": "मौसम जानकारी",
  "Feels like": "महसूस होता है",
  Humidity: "नमी",
  "Rain now": "अभी बारिश",
  Wind: "हवा",
  "Model time": "मॉडल समय",
  "Model estimate, not a reading at your farm.":
    "यह मॉडल का अनुमान है, आपके खेत की सीधी माप नहीं।",
  "Thunderstorms are forecast. Plan field work around local weather alerts.":
    "आंधी का अनुमान है। स्थानीय मौसम चेतावनी देखकर खेत का काम तय करें।",
  "Rain is possible in the next few days. Check the forecast before planning irrigation or field applications.":
    "अगले कुछ दिनों में बारिश हो सकती है। सिंचाई या छिड़काव से पहले पूर्वानुमान देखें।",
  "Hot weather is forecast. Check soil moisture and plan field work for cooler hours.":
    "गर्मी का अनुमान है। मिट्टी की नमी जाँचें और ठंडे समय में काम करें।",
  "Review soil moisture and the daily forecast as you plan field work this week.":
    "इस सप्ताह खेत का काम तय करते समय मिट्टी की नमी और मौसम देखें।",
  "General weather-based guidance. Check field conditions and product instructions before application.":
    "यह मौसम आधारित सामान्य सलाह है। उपयोग से पहले खेत की स्थिति और उत्पाद के निर्देश जाँचें।",
  "City names go to Open-Meteo; PIN codes go to the postal map service. The selected coordinates go to Open-Meteo for weather.":
    "शहर का नाम Open-Meteo और पिन कोड डाक मानचित्र सेवा को भेजा जाता है। चुने गए निर्देशांक से मौसम लिया जाता है।",
  "PIN locations are unavailable right now. Try a city name or use your location.":
    "पिन स्थान अभी उपलब्ध नहीं हैं। शहर का नाम या अपना स्थान इस्तेमाल करें।",
  "The forecast is incomplete. Please try again.":
    "पूर्वानुमान अधूरा है। फिर कोशिश करें।",
  "No mapped post office found for this PIN. Try a nearby city or use your location.":
    "इस पिन के लिए डाकघर नहीं मिला। पास का शहर या अपना स्थान चुनें।",
  "CropRx brings crop care and farm essentials into one shopping experience.":
    "CropRx फसल देखभाल और खेती के ज़रूरी उत्पाद एक ही स्थान पर लाता है।",
  "Development store · no real payments or deliveries.":
    "विकास संस्करण · वास्तविक भुगतान या डिलीवरी नहीं।",
  "View purchases and track progress": "खरीदारी और डिलीवरी की स्थिति देखें",
  "Manage delivery locations": "डिलीवरी के पते प्रबंधित करें",
};

type State = {
  language: Language;
  setLanguage: (value: Language) => void;
  t: (value: string) => string;
};
const context = createContext<State>({
  language: "en",
  setLanguage: () => {},
  t: (value) => value,
});
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem("agristore-language") === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem("agristore-language", language);
    } catch {
      /* Storage may be unavailable. */
    }
  }, [language]);
  return (
    <context.Provider
      value={{
        language,
        setLanguage,
        t: (value) => (language === "hi" ? hindi[value] || value : value),
      }}
    >
      {children}
    </context.Provider>
  );
}
export const useLanguage = () => useContext(context);
export function localize<T>(value: T, t: (text: string) => string): T {
  if (typeof value === "string") return t(value) as T;
  if (Array.isArray(value)) return value.map((item) => localize(item, t)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, localize(item, t)]),
    ) as T;
  return value;
}
