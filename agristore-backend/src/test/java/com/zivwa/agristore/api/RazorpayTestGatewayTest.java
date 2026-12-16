package com.zivwa.agristore.api;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RazorpayTestGatewayTest {
 @Test void onlyMatchingCapturedTestPaymentsAreAccepted() {
  var mapper=new ObjectMapper();
  var gateway=new RazorpayTestGateway("rzp_test_example","testSecret",mapper);
  assertFalse(new RazorpayTestGateway("rzp_live_example","testSecret",mapper).enabled());
  String signature="0ccb7dbc9ac4f1cff9b38bdfbb1d899850375871be6a5e7e190e6aea4d8968ec";
  assertTrue(gateway.validSignature("order_123","pay_456",signature));
  assertFalse(gateway.validSignature("order_other","pay_456",signature));
  var data=mapper.createObjectNode().put("order_id","order_123").put("amount",1234)
   .put("currency","INR").put("status","captured").put("captured",true);
  assertTrue(gateway.captured(data,"order_123",1234));
  assertFalse(gateway.captured(data,"order_123",1235));
  assertFalse(gateway.captured(data,"order_234",1234));
  assertFalse(gateway.captured(data.put("status","authorized"),"order_123",1234));
 }
}
