package com.zivwa.agristore;
import com.fasterxml.jackson.databind.*;
import com.google.cloud.storage.Blob;
import com.google.cloud.storage.Bucket;
import com.google.firebase.auth.*;
import com.zivwa.agristore.api.CloudPersistence;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockMultipartFile;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={"app.auth-mode=firebase-commerce","app.firebase.enabled=false"})
@AutoConfigureMockMvc
class FirebaseCommerceSecurityTest {
 @MockBean FirebaseAuth firebase;
 @MockBean CloudPersistence cloud;
 @MockBean Bucket bucket;
 @Autowired MockMvc mvc;
 @BeforeEach void prepare() throws Exception {
  when(cloud.load()).thenAnswer(i->new LinkedHashMap<String,Object>());
  when(cloud.refreshIfChanged()).thenReturn(null);
  FirebaseToken customer=mock(FirebaseToken.class);when(customer.getUid()).thenReturn("firebase-customer");when(customer.getEmail()).thenReturn("customer@example.test");when(customer.getClaims()).thenReturn(Map.of());
  FirebaseToken admin=mock(FirebaseToken.class);when(admin.getUid()).thenReturn("firebase-admin");when(admin.getClaims()).thenReturn(Map.of("admin",true));
  when(firebase.verifyIdToken("valid-customer",true)).thenReturn(customer);when(firebase.verifyIdToken("valid-admin",true)).thenReturn(admin);
  when(firebase.verifyIdToken("invalid",true)).thenThrow(new IllegalArgumentException("invalid token"));
 }
 @Test void roleLookupRequiresVerifiedIdentityAndReturnsTheMatchingRole() throws Exception {
  mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/v1/auth/me").header("Authorization","Bearer invalid")).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/v1/auth/me").header("Authorization","Bearer valid-customer"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.id").value("firebase-customer"))
   .andExpect(jsonPath("$.role").value("CUSTOMER"));
  mvc.perform(get("/api/v1/auth/me").header("Authorization","Bearer valid-admin"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.id").value("firebase-admin"))
   .andExpect(jsonPath("$.role").value("ADMIN"));
 }
 @Test void verifiedFirebaseIdentityUsesMatchedCommerceContract() throws Exception {
  mvc.perform(get("/api/v1/profile").header("Authorization","Bearer valid-customer")).andExpect(status().isOk()).andExpect(jsonPath("$.id").value("firebase-customer")).andExpect(jsonPath("$.role").value("CUSTOMER"));
  var created=mvc.perform(post("/api/v1/admin/products").header("Authorization","Bearer valid-admin").contentType("application/json").content("{\"sku\":\"TEST-FIREBASE\",\"name\":\"Test Firebase Seed\",\"slug\":\"test-firebase-seed\",\"pricePaise\":19900,\"active\":true,\"categoryIds\":[\"seeds\"],\"imageUrls\":[],\"cropTags\":[],\"nutrientTags\":[],\"pestIds\":[],\"variants\":[{\"sku\":\"TEST-FIREBASE\",\"packSize\":\"1 kg\",\"mrpPaise\":19900,\"pricePaise\":19900,\"stock\":2}]}")).andExpect(status().isOk()).andReturn();
  String id=new ObjectMapper().readTree(created.getResponse().getContentAsString()).get("id").asText();
  mvc.perform(put("/api/v1/cart/items").header("Authorization","Bearer valid-customer").contentType("application/json").content("{\"productId\":\""+id+"\",\"variantSku\":\"TEST-FIREBASE\",\"quantity\":1}")).andExpect(status().isOk()).andExpect(jsonPath("$.items[0].product.sku").value("TEST-FIREBASE"));
  verify(cloud,atLeastOnce()).save(anyMap());
 }
 @Test void claimsEnforceAdminAndInvalidTokensAreRejected() throws Exception {
  mvc.perform(get("/api/v1/admin/reports").header("Authorization","Bearer valid-customer")).andExpect(status().isForbidden());
  mvc.perform(get("/api/v1/admin/reports").header("Authorization","Bearer valid-admin")).andExpect(status().isOk());
  mvc.perform(get("/api/v1/profile").header("Authorization","Bearer invalid")).andExpect(status().isUnauthorized());
 }
 @Test void localPasswordLoginIsDisabled() throws Exception {
  mvc.perform(post("/api/v1/auth/login").contentType("application/json").content("{\"email\":\"x@example.test\",\"password\":\"irrelevant\"}")).andExpect(status().isNotFound());
 }
 @Test void adminUploadsToFirebaseBucketAndPublicMediaUsesStoredObject() throws Exception {
  byte[] png={(byte)137,80,78,71,13,10,26,10,0};
  Blob blob=mock(Blob.class);
  when(bucket.create(anyString(),any(byte[].class),eq("image/png"))).thenReturn(blob);
  when(bucket.get(anyString())).thenReturn(blob);
  when(blob.getContent()).thenReturn(png);
  var result=mvc.perform(multipart("/api/v1/admin/media").file(new MockMultipartFile("file","sample.png","image/png",png)).header("Authorization","Bearer valid-admin"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.contentType").value("image/png")).andReturn();
  String url=new ObjectMapper().readTree(result.getResponse().getContentAsString()).get("url").asText();
  assertTrue(url.matches("/api/v1/media/[a-f0-9-]{36}\\.png"));
  mvc.perform(get(url)).andExpect(status().isOk()).andExpect(content().bytes(png));
  verify(bucket).create(startsWith("media/"),any(byte[].class),eq("image/png"));
 }
}
