package com.zivwa.agristore;
import com.fasterxml.jackson.databind.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import java.nio.file.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;
@SpringBootTest(properties={"app.auth-mode=local","app.firebase.enabled=false","app.admin-email=owner@example.test","app.admin-password=Test-Admin-Password-2026"})
@AutoConfigureMockMvc
class LocalCommerceIntegrationTest {
 static Path directory;
 static {try{directory=Files.createTempDirectory("agristore-test-");}catch(Exception e){throw new RuntimeException(e);}}
 @DynamicPropertySource static void props(DynamicPropertyRegistry r){r.add("app.local-data",()->directory.resolve("store.json").toString());r.add("app.media-dir",()->directory.resolve("uploads").toString());}
 @Autowired MockMvc mvc; @Autowired ObjectMapper json;
 JsonNode call(MockHttpServletRequestBuilder request,int status) throws Exception {return json.readTree(mvc.perform(request).andExpect(status().is(status)).andReturn().getResponse().getContentAsString());}
 String register(String email) throws Exception {return call(post("/api/v1/auth/register").contentType("application/json").content("{\"name\":\"Test Farmer\",\"email\":\""+email+"\",\"password\":\"Strong-Password-2026\"}"),200).get("token").asText();}
 @Test void adminCanPublishAndReassignBrandWithoutLosingLogo() throws Exception {
  var admin = call(post("/api/v1/auth/login").contentType("application/json").content("""
    {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
    """), 200);
  String auth = "Bearer " + admin.get("token").asText();
  var output = new java.io.ByteArrayOutputStream();
  javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(2, 2, 1), "png", output);
  var logo = new org.springframework.mock.web.MockMultipartFile("file", "logo.png", "image/png", output.toByteArray());
  String endpoint = "/api/v1/admin/brands";
  mvc.perform(multipart(endpoint).file(logo)).andExpect(status().isUnauthorized());
  var saved = call(multipart(endpoint).file(logo).param("name", "Test Brand")
    .param("placements", "top", "seeds").header("Authorization", auth), 200);
  assertEquals(2, saved.get("placements").size());
  var edited = call(multipart(endpoint).param("name", "Test Brand")
    .param("placements", "pesticides").header("Authorization", auth), 200);
  assertEquals(saved.get("imageUrl"), edited.get("imageUrl"));
  assertEquals(edited, call(get("/api/v1/brands"), 200).get(0));
  mvc.perform(get(java.net.URI.create(edited.get("imageUrl").asText())))
    .andExpect(status().isOk()).andExpect(content().bytes(output.toByteArray()));
 }
 @Test void onlyAnAdminCanReplaceADealSlideAndItsPublicPreview() throws Exception {
  var admin=call(post("/api/v1/auth/login").contentType("application/json").content("""
   {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
   """),200);
  String authorization="Bearer "+admin.get("token").asText();
  byte[] gif=java.util.Base64.getDecoder().decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
  var file=new org.springframework.mock.web.MockMultipartFile("file","slide.gif","image/gif",gif);
  mvc.perform(multipart("/api/v1/admin/deal-slides/2").file(file)).andExpect(status().isUnauthorized());
  var saved=call(multipart("/api/v1/admin/deal-slides/2").file(file).header("Authorization",authorization),200);
  assertEquals(saved,call(get("/api/v1/deal-slides"),200).get("2"));
  String gifPath=java.net.URLDecoder.decode(saved.get("imageUrl").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  String posterPath=java.net.URLDecoder.decode(saved.get("posterUrl").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(gifPath.startsWith("Deals of the Day/Groundnut/"));
  mvc.perform(get("/api/v1/media/asset").param("path",gifPath))
   .andExpect(status().isOk()).andExpect(content().contentType("image/gif")).andExpect(content().bytes(gif));
  mvc.perform(get("/api/v1/media/asset").param("path",posterPath))
   .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
  var bannerFile=new org.springframework.mock.web.MockMultipartFile("file","banner.png","image/png",
   Files.readAllBytes(directory.resolve("uploads").resolve(posterPath)));
  var banner=call(multipart("/api/v1/admin/home-banners/2").file(bannerFile).header("Authorization",authorization),200);
  assertEquals(banner,call(get("/api/v1/home-banners"),200).get("2"));
  assertEquals(saved,call(get("/api/v1/deal-slides"),200).get("2"));
  String bannerPath=java.net.URLDecoder.decode(banner.get("imageUrl").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(bannerPath.startsWith("Homepage Banners/Seasonal Offers/"));
  mvc.perform(get("/api/v1/media/asset").param("path",bannerPath))
   .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
  assertTrue(Files.readString(directory.resolve("store.json")).contains("dealSlides"));
 }
 @Test void diseaseIsPublishedUnderItsLinkedCrop() throws Exception {
  var admin=call(post("/api/v1/auth/login").contentType("application/json").content("""
   {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
   """),200);
  String authorization="Bearer "+admin.get("token").asText();
  call(post("/api/v1/admin/pests").header("Authorization",authorization).contentType("application/json").content("""
   {"name":"Test rice disease","slug":"test-rice-disease","kind":"disease","cropIds":["rice"],"imageUrl":"/images/rice.jpg"}
   """),200);
  assertEquals("disease",call(get("/api/v1/pests/test-rice-disease"),200).get("kind").asText());
  assertTrue(call(get("/api/v1/crops/rice/pests"),200).toString().contains("test-rice-disease"));
  assertFalse(call(get("/api/v1/crops/cotton/pests"),200).toString().contains("test-rice-disease"));
 }

 @Test void cropStagesKeepTheirOrderAndSurviveOlderUpdates() throws Exception {
  var admin=call(post("/api/v1/auth/login").contentType("application/json").content("""
   {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
   """),200);
  String authorization="Bearer "+admin.get("token").asText();
  String crop="""
   {"name":"Stage test crop","slug":"stage-test-crop","description":"Example",
    "imageUrl":"/images/rice.jpg","stages":[
     {"id":"start","name":"Establishment","imageUrl":"/assets/crop-guide-germination.webp","days":12},
     {"id":"finish","name":"Harvest","imageUrl":"/images/rice.jpg","days":30}]}
   """;
  call(post("/api/v1/admin/crops").header("Authorization",authorization).contentType("application/json").content(crop),200);
  var saved=call(get("/api/v1/crops/stage-test-crop"),200);
  assertEquals("Establishment",saved.at("/stages/0/name").asText());
  assertEquals(30,saved.at("/stages/1/days").asInt());
  call(put("/api/v1/admin/crops/stage-test-crop").header("Authorization",authorization)
   .contentType("application/json").content("{\"name\":\"Renamed crop\",\"imageUrl\":\"/images/rice.jpg\"}"),200);
  assertEquals("finish",call(get("/api/v1/crops/stage-test-crop"),200).at("/stages/1/id").asText());
  assertTrue(Files.readString(directory.resolve("store.json")).contains("Establishment"));
 }

 @Test void productImagesFollowPlacementAndRejectUnrelatedPests() throws Exception {
  var admin=call(post("/api/v1/auth/login").contentType("application/json").content("""
   {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
   """),200);
  String authorization="Bearer "+admin.get("token").asText();
  byte[] png=java.util.Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=");
  var file=new org.springframework.mock.web.MockMultipartFile("file","sample.png","image/png",png);
  var uploaded=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","pest").param("crop","rice").param("pest","stem-borer").param("product","sample-product"),200);
  String url=uploaded.get("url").asText();
  String path=java.net.URLDecoder.decode(url.split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(path.startsWith("Pest control/Rice/Stem borer/sample-product/"));
  mvc.perform(get("/api/v1/media/asset").param("path",path))
   .andExpect(status().isOk()).andExpect(content().bytes(png));
  var category=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","categories").param("type","fungicides").param("product","fungicides123"),200);
  String categoryPath=java.net.URLDecoder.decode(category.get("url").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(categoryPath.startsWith("Categories/Fungicides/fungicides123/"));
  mvc.perform(get("/api/v1/media/asset").param("path",categoryPath)).andExpect(status().isOk());
  var seeds=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","seeds").param("product","seed-product"),200);
  String seedsPath=java.net.URLDecoder.decode(seeds.get("url").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(seedsPath.startsWith("Categories/Seeds/seed-product/"));
  var npk=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","npk-micronutrients").param("product","npk-product"),200);
  String npkPath=java.net.URLDecoder.decode(npk.get("url").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(npkPath.startsWith("Categories/N.P.K/npk-product/"));
  var kit=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","kits").param("crop","rice").param("stage","germination-seedling").param("product","rice-kit"),200);
  String kitPath=java.net.URLDecoder.decode(kit.get("url").asText().split("path=",2)[1],java.nio.charset.StandardCharsets.UTF_8);
  assertTrue(kitPath.startsWith("Complete Crop Kit/Rice/germination-seedling/rice-kit/"));
  mvc.perform(get("/api/v1/media/asset").param("path",kitPath)).andExpect(status().isOk()).andExpect(content().bytes(png));
  mvc.perform(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","pest").param("crop","rice").param("pest","pink-bollworm").param("product","sample-product"))
   .andExpect(status().isUnprocessableEntity());
 }

 @Test void productDetailsArePublishedAndPersisted() throws Exception {
  var session=call(post("/api/v1/auth/login").contentType("application/json").content("""
   {"email":"owner@example.test","password":"Test-Admin-Password-2026"}
   """),200);
  var input=(com.fasterxml.jackson.databind.node.ObjectNode)json.readTree("""
   {"sku":"LAYOUT-TEST","name":"Layout test","pricePaise":1000,"active":true,"mainSection":"categories","subCategory":"seeds",
    "imageUrls":[],
    "categoryIds":["seeds"],"details":{"tagline":"Short overview","application":"Label instructions",
    "dosageTable":[{"cells":["Product","Pack"]},{"cells":["Test seed","100 g"]}],
    "passport":[{"heading":"Manufacturer","description":"Test manufacturer"}],
    "faqs":[{"heading":"Where is the label?","description":"On the package."}]}}
   """);
  String authorization="Bearer "+session.get("token").asText();
  mvc.perform(post("/api/v1/admin/products/validate?files=1").header("Authorization",authorization)
   .contentType("application/json").content(input.toString())).andExpect(status().isOk());
  var png = new java.io.ByteArrayOutputStream();
  javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(2,2,1),"png",png);
  var file=new org.springframework.mock.web.MockMultipartFile("file","seed.png","image/png",png.toByteArray());
  var image=call(multipart("/api/v1/admin/media").file(file).header("Authorization",authorization)
   .param("section","categories").param("type","seeds").param("product","seed-test"),200).get("url").asText();
  assertTrue(java.net.URLDecoder.decode(image,java.nio.charset.StandardCharsets.UTF_8).contains("Categories/Seeds/seed-test/"));
  input.putArray("imageUrls").add(image);
  var created=call(post("/api/v1/admin/products").header("Authorization",authorization)
   .contentType("application/json").content(input.toString()),200);
  String id=created.get("id").asText();
  var published=call(get("/api/v1/products/"+id),200);
  assertEquals("seeds",published.at("/categoryIds/0").asText());
  assertEquals("100 g",published.at("/details/dosageTable/1/cells/1").asText());
  assertEquals(image,published.at("/imageUrls/0").asText());
  mvc.perform(post("/api/v1/admin/products/validate?files=1").header("Authorization",authorization)
   .contentType("application/json").content(input.toString())).andExpect(status().isConflict());
  assertEquals("Short overview",call(get("/api/v1/products/"+id),200).at("/details/tagline").asText());
  var updated=((com.fasterxml.jackson.databind.node.ObjectNode)created).deepCopy();
  updated.put("availableStock",5);
  call(put("/api/v1/admin/products/"+id).header("Authorization",authorization)
   .contentType("application/json").content(updated.toString()),200);
  var saved=call(get("/api/v1/products/"+id),200);
  assertEquals("Test manufacturer",saved.at("/details/passport/0/description").asText());
  assertEquals("On the package.",saved.at("/details/faqs/0/description").asText());
  assertTrue(Files.readString(directory.resolve("store.json")).contains("Test manufacturer"));
 }

 @Test void checkoutPersistsAndIsIdempotentAndOwned() throws Exception {
  String token=register("farmer@example.test"),other=register("other@example.test");
  String auth="Bearer "+token;
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  var product=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin).contentType("application/json").content("{\"sku\":\"TEST-CHECKOUT\",\"name\":\"Test Checkout Seed\",\"slug\":\"test-checkout-seed\",\"pricePaise\":19900,\"active\":true,\"categoryIds\":[\"seeds\"],\"imageUrls\":[],\"cropTags\":[],\"nutrientTags\":[],\"pestIds\":[],\"variants\":[{\"sku\":\"TEST-CHECKOUT\",\"packSize\":\"1 kg\",\"mrpPaise\":19900,\"pricePaise\":19900,\"stock\":25}]}"),200);
  String productId=product.get("id").asText();
  call(post("/api/v1/cart/items").header("Authorization",auth).contentType("application/json").content("{\"productId\":\""+productId+"\",\"variantSku\":\"TEST-CHECKOUT\",\"quantity\":1}"),200);
  call(post("/api/v1/cart/items").header("Authorization",auth).contentType("application/json").content("{\"productId\":\""+productId+"\",\"variantSku\":\"TEST-CHECKOUT\",\"quantity\":1}"),200);
  var cart=call(get("/api/v1/cart").header("Authorization",auth),200);assertEquals("TEST-CHECKOUT",cart.at("/items/0/product/sku").asText());assertEquals(39800,cart.get("totalPaise").asLong());
  var addr=call(post("/api/v1/addresses").header("Authorization",auth).contentType("application/json").content("{\"name\":\"Farmer\",\"phone\":\"9876543210\",\"line1\":\"Farm Road\",\"city\":\"Pune\",\"state\":\"MH\",\"postalCode\":\"411001\"}"),200);
  String body="{\"addressId\":\""+addr.get("id").asText()+"\",\"paymentMethod\":\"COD\"}";
  var order=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","checkout-one").contentType("application/json").content(body),200);
  var again=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","checkout-one").contentType("application/json").content(body),200);assertEquals(order.get("id"),again.get("id"));
  mvc.perform(get("/api/v1/orders/"+order.get("id").asText()).header("Authorization","Bearer "+other)).andExpect(status().isNotFound());
  mvc.perform(post("/api/v1/orders/"+order.get("id").asText()+"/test-payment").header("Authorization",auth).contentType("application/json").content("{\"success\":true}")).andExpect(status().isNotFound());
  assertEquals(23,call(get("/api/v1/products/"+productId),200).at("/variants/0/stock").asInt());
  assertTrue(Files.readString(directory.resolve("store.json")).contains(order.get("id").asText()));
  mvc.perform(post("/api/v1/auth/logout").header("Authorization",auth)).andExpect(status().isOk());
  mvc.perform(get("/api/v1/profile").header("Authorization",auth)).andExpect(status().isUnauthorized());
 }
 @Test void productsWithoutSpecifiedStockCanBeAddedAndPurchased() throws Exception {
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content(
   "{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  var product=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin)
   .contentType("application/json").content("""
    {"sku":"UNTRACKED-SEED","name":"Untracked Seed","slug":"untracked-seed","pricePaise":19900,
     "active":true,"categoryIds":["seeds"],"imageUrls":[],
     "variants":[{"sku":"UNTRACKED-SEED","packSize":"1 kg","mrpPaise":19900,"pricePaise":19900}]}
    """),200);
  String productId=product.get("id").asText();
  String auth="Bearer "+register("untracked-buyer@example.test");
  var cart=call(post("/api/v1/cart/items").header("Authorization",auth).contentType("application/json")
   .content("{\"productId\":\""+productId+"\",\"variantSku\":\"UNTRACKED-SEED\",\"quantity\":2}"),200);
  assertEquals(2,cart.at("/items/0/quantity").asInt());
  assertTrue(cart.at("/items/0/product/availableStock").isNull());
  var address=call(post("/api/v1/addresses").header("Authorization",auth).contentType("application/json")
   .content("{\"name\":\"Farmer\",\"phone\":\"9876543210\",\"line1\":\"Farm Road\",\"city\":\"Pune\",\"state\":\"MH\",\"postalCode\":\"411001\"}"),200);
  var order=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","untracked-checkout")
   .contentType("application/json").content("{\"addressId\":\""+address.get("id").asText()+"\",\"paymentMethod\":\"COD\"}"),200);
  assertEquals(39800,order.get("totalPaise").asLong());
  var updated=call(get("/api/v1/products/"+productId),200);
  assertTrue(updated.at("/variants/0/stock").isNull());
  assertTrue(updated.get("availableStock").isNull());
 }
 @Test void adminAndRegistrationRolesAreEnforced() throws Exception {
  String token=register("customer@example.test");mvc.perform(get("/api/v1/admin/reports").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  call(get("/api/v1/admin/reports").header("Authorization","Bearer "+admin),200);
  call(get("/api/v1/admin/customers").header("Authorization","Bearer "+admin),200);
  var persisted=json.readTree(Files.readString(directory.resolve("store.json")));assertFalse(persisted.toString().contains("Strong-Password-2026"));
 }
 @Test void publishedPestProductUsesSelectedVariantPriceAndStock() throws Exception {
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  String body="""
   {"sku":"TEST-500","name":"Test Rice Pest Pack","slug":"test-rice-pest-pack","brand":"Test Brand","description":"Demo only","pricePaise":70000,"availableStock":7,"active":true,
    "categoryIds":["pest-control"],"imageUrls":[],"cropTags":["rice"],"pestIds":["stem-borer"],"mainSection":"pest",
    "variants":[{"sku":"TEST-500","packSize":"500 g","mrpPaise":80000,"pricePaise":70000,"stock":4},{"sku":"TEST-1000","packSize":"1 Kg","mrpPaise":140000,"pricePaise":120000,"stock":3}]}
   """;
  var created=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin).contentType("application/json").content(body),200);
  String id=created.get("id").asText();
  assertEquals(id,call(get("/api/v1/products/slug/test-rice-pest-pack"),200).get("id").asText());
  assertTrue(call(get("/api/v1/pests/stem-borer/products"),200).toString().contains(id));
  String farmer=register("variant-buyer@example.test");
  String auth="Bearer "+farmer;
  var cart=call(put("/api/v1/cart/items").header("Authorization",auth).contentType("application/json").content("{\"productId\":\""+id+"\",\"variantSku\":\"TEST-1000\",\"quantity\":2}"),200);
  assertEquals(240000,cart.get("totalPaise").asLong());
  assertEquals("TEST-1000",cart.at("/items/0/product/sku").asText());
  var address=call(post("/api/v1/addresses").header("Authorization",auth).contentType("application/json").content("{\"name\":\"Farmer\",\"phone\":\"9876543210\",\"line1\":\"Farm Road\",\"city\":\"Pune\",\"state\":\"MH\",\"postalCode\":\"411001\"}"),200);
  var order=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","variant-order").contentType("application/json").content("{\"addressId\":\""+address.get("id").asText()+"\",\"paymentMethod\":\"COD\"}"),200);
  assertEquals(240000,order.get("totalPaise").asLong());
  var updated=call(get("/api/v1/products/slug/test-rice-pest-pack"),200);
  assertEquals(1,updated.at("/variants/1/stock").asInt());
 }
 @Test void onlyAdminCanPermanentlyDeleteProductAndItsVariants() throws Exception {
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  String customer=register("delete-check@example.test");
  var created=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin).contentType("application/json").content("{\"sku\":\"DELETE-100\",\"name\":\"Delete Test Product\",\"slug\":\"delete-test-product\",\"pricePaise\":25000,\"active\":true,\"categoryIds\":[\"seeds\"],\"imageUrls\":[],\"variants\":[{\"sku\":\"DELETE-100\",\"packSize\":\"100 ml\",\"mrpPaise\":30000,\"pricePaise\":25000,\"stock\":10},{\"sku\":\"DELETE-200\",\"packSize\":\"200 ml\",\"mrpPaise\":55000,\"pricePaise\":50000,\"stock\":5}]}"),200);
  String id=created.get("id").asText();
  call(put("/api/v1/cart/items").header("Authorization","Bearer "+customer).contentType("application/json").content("{\"productId\":\""+id+"\",\"variantSku\":\"DELETE-200\",\"quantity\":1}"),200);
  mvc.perform(delete("/api/v1/admin/products/"+id+"/permanent")).andExpect(status().isUnauthorized());
  mvc.perform(delete("/api/v1/admin/products/"+id+"/permanent").header("Authorization","Bearer "+customer)).andExpect(status().isForbidden());
  mvc.perform(delete("/api/v1/admin/products/"+id+"/permanent").header("Authorization","Bearer "+admin)).andExpect(status().isNoContent());
  mvc.perform(get("/api/v1/products/"+id)).andExpect(status().isNotFound());
  assertEquals(0,call(get("/api/v1/cart").header("Authorization","Bearer "+customer),200).get("items").size());
  assertFalse(Files.readString(directory.resolve("store.json")).contains(id));
 }
 @Test void couponIsAdminManagedAndOrderKeepsDiscountAndImage() throws Exception {
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  String farmer=register("coupon-buyer@example.test");
  String auth="Bearer "+farmer;
  mvc.perform(put("/api/v1/admin/coupons/HARVEST10").header("Authorization",auth).contentType("application/json").content("{}")) .andExpect(status().isForbidden());
  call(put("/api/v1/admin/coupons/HARVEST10").header("Authorization","Bearer "+admin).contentType("application/json").content("{\"discountType\":\"PERCENT\",\"value\":10,\"minOrderPaise\":10000,\"maxDiscountPaise\":0,\"active\":true}"),200);
  var product=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin).contentType("application/json").content("{\"sku\":\"COUPON-TEST\",\"name\":\"Coupon Test Seed\",\"slug\":\"coupon-test-seed\",\"pricePaise\":25000,\"active\":true,\"categoryIds\":[\"seeds\"],\"imageUrls\":[\"https://example.com/seed.jpg\"],\"variants\":[{\"sku\":\"COUPON-TEST\",\"packSize\":\"1 kg\",\"mrpPaise\":30000,\"pricePaise\":25000,\"stock\":10}]}"),200);
  String id=product.get("id").asText();
  call(put("/api/v1/cart/items").header("Authorization",auth).contentType("application/json").content("{\"productId\":\""+id+"\",\"variantSku\":\"COUPON-TEST\",\"quantity\":2}"),200);
  var quote=call(post("/api/v1/checkout/quote").header("Authorization",auth).contentType("application/json").content("{\"couponCode\":\"harvest10\"}"),200);
  assertEquals(5000,quote.get("discountPaise").asLong());assertEquals(45000,quote.get("totalPaise").asLong());
  var address=call(post("/api/v1/addresses").header("Authorization",auth).contentType("application/json").content("{\"name\":\"Farmer\",\"phone\":\"9876543210\",\"line1\":\"Farm Road\",\"city\":\"Pune\",\"state\":\"MH\",\"postalCode\":\"411001\"}"),200);
  var order=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","coupon-order").contentType("application/json").content("{\"addressId\":\""+address.get("id").asText()+"\",\"paymentMethod\":\"COD\",\"couponCode\":\"HARVEST10\"}"),200);
  assertEquals(45000,order.get("totalPaise").asLong());
  assertEquals("https://example.com/seed.jpg",order.at("/items/0/imageUrl").asText());
  assertEquals("https://example.com/seed.jpg",call(get("/api/v1/orders/"+order.get("id").asText()).header("Authorization",auth),200).at("/items/0/imageUrl").asText());
 }
}
