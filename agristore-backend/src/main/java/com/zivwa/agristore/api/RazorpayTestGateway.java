package com.zivwa.agristore.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.*;
import java.security.*;
import java.time.Duration;
import java.util.*;
import static java.nio.charset.StandardCharsets.UTF_8;

@Component
class RazorpayTestGateway {
 private final String key, secret;
 private final ObjectMapper mapper;
 private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

 RazorpayTestGateway(@Value("${RAZORPAY_KEY_ID:}") String key,
                     @Value("${RAZORPAY_KEY_SECRET:}") String secret, ObjectMapper mapper) {
  this.key=key.trim();
  this.secret=secret.trim();
  this.mapper=mapper;
 }
 boolean enabled(){return key.startsWith("rzp_test_") && !secret.isBlank();}
 String publicKey(){return key;}

 private JsonNode request(String path, Map<String,Object> body){
  if(!enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Razorpay test mode is not configured");
  try {
   String auth=Base64.getEncoder().encodeToString((key+":"+secret).getBytes(UTF_8));
   var req=HttpRequest.newBuilder(URI.create("https://api.razorpay.com/v1/"+path))
     .timeout(Duration.ofSeconds(12)).header("Authorization","Basic "+auth);
   if(body!=null) req.header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)));
   var response=client.send(req.build(),HttpResponse.BodyHandlers.ofString());
   if(response.statusCode()/100==2) return mapper.readTree(response.body());
  } catch(InterruptedException e){Thread.currentThread().interrupt();}
    catch(java.io.IOException ignored){}
  throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Unable to contact Razorpay or validate the test account. Retry from My orders.");
 }
 String create(String receipt,long amount){
  var result=request("orders",Map.of("amount",amount,"currency","INR","receipt",receipt));
  String id=result.path("id").asText("");
  if(!id.matches("order_[a-zA-Z0-9]+") || !matchesTotal(result,amount))
   throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Unexpected Razorpay order");
  return id;
 }
 private boolean matchesTotal(JsonNode data,long amount){
  return data.path("amount").asLong(-1)==amount && "INR".equals(data.path("currency").asText());
 }
 boolean validSignature(String order,String payment,String signature){
  if(!enabled() || !payment.matches("pay_[a-zA-Z0-9]+") || !signature.matches("[a-fA-F0-9]{64}"))return false;
  try {
   Mac mac=Mac.getInstance("HmacSHA256");
   mac.init(new SecretKeySpec(secret.getBytes(UTF_8),"HmacSHA256"));
   return MessageDigest.isEqual(mac.doFinal((order+"|"+payment).getBytes(UTF_8)),HexFormat.of().parseHex(signature));
  } catch(GeneralSecurityException e){throw new IllegalStateException(e);}
 }
 boolean captured(JsonNode data,String order,long amount){
  return order.equals(data.path("order_id").asText()) && matchesTotal(data,amount)
   && "captured".equals(data.path("status").asText()) && data.path("captured").asBoolean();
 }
 String check(String order,long amount,Map<String,String> callback){
  if(callback.isEmpty()){
   // Recover a captured payment if the browser closed before the handler ran.
   for(var item:request("orders/"+order+"/payments",null).path("items"))
    if(captured(item,order,amount))return item.path("id").asText();
   return null;
  }
  String payment=Objects.toString(callback.get("razorpay_payment_id"),"");
  if(!order.equals(callback.get("razorpay_order_id")) ||
     !validSignature(order,payment,Objects.toString(callback.get("razorpay_signature"),"")))
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid payment signature");
  var data=request("payments/"+payment,null);
  return payment.equals(data.path("id").asText()) && captured(data,order,amount) ? payment : null;
 }
}
