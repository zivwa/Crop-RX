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
@SpringBootTest(properties={"app.auth-mode=local","app.track-stock=false","app.firebase.enabled=false","app.admin-email=owner@example.test","app.admin-password=Test-Admin-Password-2026"})
@AutoConfigureMockMvc
class UnmanagedCartTest {
 static Path directory;
 static {try{directory=Files.createTempDirectory("agristore-test-");}catch(Exception e){throw new RuntimeException(e);}}
 @DynamicPropertySource static void props(DynamicPropertyRegistry r){r.add("app.local-data",()->directory.resolve("store.json").toString());r.add("app.media-dir",()->directory.resolve("uploads").toString());}
 @Autowired MockMvc mvc; @Autowired ObjectMapper json;
 JsonNode call(MockHttpServletRequestBuilder request,int status) throws Exception {return json.readTree(mvc.perform(request).andExpect(status().is(status)).andReturn().getResponse().getContentAsString());}
 String register(String email) throws Exception {return call(post("/api/v1/auth/register").contentType("application/json").content("{\"name\":\"Test Farmer\",\"email\":\""+email+"\",\"password\":\"Strong-Password-2026\"}"),200).get("token").asText();}
 @Test void legacyZeroStockPacksCanBeAddedTwiceAndPurchased() throws Exception {
  String admin=call(post("/api/v1/auth/login").contentType("application/json").content(
   "{\"email\":\"owner@example.test\",\"password\":\"Test-Admin-Password-2026\"}"),200).get("token").asText();
  var product=call(post("/api/v1/admin/products").header("Authorization","Bearer "+admin)
   .contentType("application/json").content("""
    {"sku":"Seed 001","name":"Untracked Seed","slug":"untracked-seed","pricePaise":19900,
     "active":true,"categoryIds":["seeds"],"imageUrls":[],
     "variants":[{"sku":"Seed 001","stock":0,"packSize":"1 kg","mrpPaise":19900,"pricePaise":19900}]}
    """),200);
  String productId=product.get("id").asText();
  String auth="Bearer "+register("untracked-buyer@example.test");
  call(post("/api/v1/cart/items").header("Authorization",auth).contentType("application/json")
   .content("{\"productId\":\""+productId+"\",\"variantSku\":\"Seed 001\",\"quantity\":1}"),200);
  var cart=call(post("/api/v1/cart/items").header("Authorization",auth).contentType("application/json")
   .content("{\"productId\":\""+productId+"\",\"variantSku\":\"Seed 001\",\"quantity\":1}"),200);
  assertEquals(2,cart.at("/items/0/quantity").asInt());
  assertEquals(productId+"::Seed 001",cart.at("/items/0/product/id").asText());
  var address=call(post("/api/v1/addresses").header("Authorization",auth).contentType("application/json")
   .content("{\"name\":\"Farmer\",\"phone\":\"9876543210\",\"line1\":\"Farm Road\",\"city\":\"Pune\",\"state\":\"MH\",\"postalCode\":\"411001\"}"),200);
  var order=call(post("/api/v1/orders").header("Authorization",auth).header("Idempotency-Key","untracked-checkout")
   .contentType("application/json").content("{\"addressId\":\""+address.get("id").asText()+"\",\"paymentMethod\":\"COD\"}"),200);
  assertEquals(39800,order.get("totalPaise").asLong());
  var updated=call(get("/api/v1/products/"+productId),200);
  assertEquals(0,updated.at("/variants/0/stock").asInt(-1));
  assertEquals(0,updated.get("availableStock").asInt(-1));
 }
}
