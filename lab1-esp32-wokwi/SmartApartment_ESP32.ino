#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <ESP32Servo.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// ================= CẤU HÌNH HỆ THỐNG =================
#define CHAY_TREN_WOKWI true
#if CHAY_TREN_WOKWI
  const char* tenWifi = "Wokwi-GUEST";
  const char* matKhauWifi = "";
#else
  const char* tenWifi = "Ten_WiFi_Cua_Ban";
  const char* matKhauWifi = "Mat_Khau_WiFi";
#endif

// Đổi thành true và điền link Render (hoặc IP local) sau khi deploy xong Lab 2
#define DUNG_CLOUD_API false
const char* DIA_CHI_SERVER = "https://smart-apartment-backend.onrender.com/api";
const char* MA_CAN_HO = "A-1204";

// ================= ĐỊNH NGHĨA CHÂN KẾT NỐI =================
// Nhóm cảm biến ADC1 (chạy ổn định cùng Wi-Fi)
#define CHAN_GAS_KHOI 34       // Biến trở 1: Cảm biến Khói & Gas (MQ-2)
#define CHAN_ANH_SANG 35       // LDR Photoresistor: Cảm biến ánh sáng
#define CHAN_KHONG_KHI 32      // Biến trở 2: Chất lượng không khí CO (ppm) & bụi mịn PM2.5
#define CHAN_RO_NUOC 33        // Biến trở 3: Cảm biến rò rỉ nước sàn

// Nhóm cảm biến số & Nút nhấn
#define CHAN_DHT 15
#define LOAI_DHT DHT22
#define CHAN_PIR 27
#define CHAN_SIEU_AM_TRIG 13
#define CHAN_SIEU_AM_ECHO 23
#define CHAN_CAM_BIEN_CUA 14   // Slide switch: HIGH = Cửa đang mở/cạy
#define CHAN_NUT_RFID 26       // Nút quẹt thẻ từ RFID cư dân (INPUT_PULLUP)

// Nhóm thiết bị chấp hành
#define CHAN_COI 19
#define CHAN_DEN_BAO_DONG 17   // LED Đỏ: Báo cháy / Chống trộm / Rò nước
#define CHAN_DEN_CAN_HO 2      // LED Vàng: Đèn trong căn hộ
#define CHAN_DEN_HANH_LANG 4   // LED Xanh dương: Chiếu sáng công cộng
#define CHAN_QUAT_LOC_KHI 16   // LED Xanh lá: Quạt hút khói / Thông gió / Lọc khí
#define CHAN_VAN_DIEN_NUOC 25  // LED Cam: Sáng = Đang cấp bình thường; Tắt = Đã khóa van & Ngắt điện
#define CHAN_SERVO_CUA 18      // Khóa cửa chính & Cửa thoát hiểm
#define CHAN_SERVO_BARIE 5     // Thanh chắn Barie bãi đỗ xe

// ================= NGƯỠNG AN TOÀN & TỰ ĐỘNG =================
const int NGUONG_GAS = 2500;
const float NGUONG_QUA_NHIET = 40.0;
const int NGUONG_CO_PPM = 50;
const int NGUONG_PM25 = 75;
const int NGUONG_RO_NUOC = 60; // >= 60% là rò rỉ nước
const int NGUONG_TOI = 35;     // < 35% sáng là trời tối
const float NGUONG_CO_XE_CM = 50.0;

DHT camBienNhietAm(CHAN_DHT, LOAI_DHT);
Servo servoCua;
Servo servoBarie;
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Trạng thái thiết bị đồng bộ từ Cloud / App
bool denCanHo = false;
bool denHanhLang = false;
bool quatHutLocKhi = false;
bool cuaDangMo = false;
bool barieDangMo = false;
bool cheDoVangNha = false;
bool tuDongHanhLang = true;
bool tuDongQuat = true;

// Bộ đếm đo điện nước thông minh (Smart Metering)
float chiSoDienKwh = 142.50;
float chiSoNuocM3 = 18.20;

// Sự kiện tức thời giữ 6 giây để Cloud kịp đồng bộ
bool suKienRFID = false;
unsigned long thoiDiemRFID = 0;
String maPinVuaNhap = "";

unsigned long thoiDiemDongBo = 0;
unsigned long thoiDiemLCD = 0;
int trangLCD = 0;

void setup() {
  Serial.begin(115200);

  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);

  pinMode(CHAN_PIR, INPUT);
  pinMode(CHAN_CAM_BIEN_CUA, INPUT);
  pinMode(CHAN_NUT_RFID, INPUT_PULLUP);
  pinMode(CHAN_SIEU_AM_TRIG, OUTPUT);
  pinMode(CHAN_SIEU_AM_ECHO, INPUT);

  pinMode(CHAN_COI, OUTPUT);
  pinMode(CHAN_DEN_BAO_DONG, OUTPUT);
  pinMode(CHAN_DEN_CAN_HO, OUTPUT);
  pinMode(CHAN_DEN_HANH_LANG, OUTPUT);
  pinMode(CHAN_QUAT_LOC_KHI, OUTPUT);
  pinMode(CHAN_VAN_DIEN_NUOC, OUTPUT);

  camBienNhietAm.begin();
  servoCua.attach(CHAN_SERVO_CUA);
  servoBarie.attach(CHAN_SERVO_BARIE);
  servoCua.write(0);
  servoBarie.write(0);

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("CHUNG CU IOT BMS");
  lcd.setCursor(0, 1);
  lcd.print("A-1204 San sang!");

  WiFi.mode(WIFI_STA);
  Serial.print("Dang ket noi Wi-Fi");
  #if CHAY_TREN_WOKWI
    WiFi.begin(tenWifi, matKhauWifi, 6);
  #else
    WiFi.begin(tenWifi, matKhauWifi);
  #endif

  int thu = 0;
  while (WiFi.status() != WL_CONNECTED && thu < 10) {
    delay(300);
    Serial.print(".");
    thu++;
  }
  Serial.println(WiFi.status() == WL_CONNECTED ? "\nWi-Fi OK! IP: " + WiFi.localIP().toString() : "\nChay ngoai tuyen.");
  Serial.println("Lenh Serial: [1] Den nha | [2] Cua | [3] Barie | [4] Vang nha | hoac go PIN:123456");
  delay(800);
}

float docSieuAmBaiXe() {
  digitalWrite(CHAN_SIEU_AM_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(CHAN_SIEU_AM_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(CHAN_SIEU_AM_TRIG, LOW);
  long t = pulseIn(CHAN_SIEU_AM_ECHO, HIGH, 25000);
  if (t == 0) return 200.0;
  return t * 0.034 / 2.0;
}

void kiemTraMaPinTrenCloud(String pinCode) {
  if (!DUNG_CLOUD_API || WiFi.status() != WL_CONNECTED) {
    Serial.println("-> [PIN OFFLINE] Da nhan PIN: " + pinCode + " (Mo cua)");
    cuaDangMo = true;
    return;
  }
  HTTPClient http;
  http.setTimeout(3000);
  http.begin(String(DIA_CHI_SERVER) + "/access/verify-pin");
  http.addHeader("Content-Type", "application/json");
  String body = "{\"apartmentId\":\"" + String(MA_CAN_HO) + "\",\"pin\":\"" + pinCode + "\"}";
  int code = http.POST(body);
  if (code == 200) {
    Serial.println("-> [PIN HOP LE] Mo cua & cap quyen thang may!");
    cuaDangMo = true;
  } else {
    Serial.println("-> [PIN SAI HOAC HET HAN] HTTP: " + String(code));
  }
  http.end();
}

void loop() {
  // 1. Đọc lệnh test & Nhập mã PIN từ Serial Monitor
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "1") denCanHo = !denCanHo;
    else if (cmd == "2") cuaDangMo = !cuaDangMo;
    else if (cmd == "3") barieDangMo = !barieDangMo;
    else if (cmd == "4") cheDoVangNha = !cheDoVangNha;
    else if (cmd.startsWith("PIN:")) {
      maPinVuaNhap = cmd.substring(4);
      maPinVuaNhap.trim();
      kiemTraMaPinTrenCloud(maPinVuaNhap);
    }
  }

  // 2. Sự kiện quẹt thẻ RFID cư dân (Phân tầng thang máy + Mở sảnh/barie)
  if (digitalRead(CHAN_NUT_RFID) == LOW) {
    if (!suKienRFID) Serial.println("-> [RFID] The cu dan hop le: Cap quyen Tang 12 & Mo cua!");
    suKienRFID = true;
    thoiDiemRFID = millis();
  }
  if (suKienRFID && (millis() - thoiDiemRFID > 6000)) {
    suKienRFID = false;
  }

  // 3. Đọc toàn bộ các cảm biến môi trường & an ninh
  float nhietDo = camBienNhietAm.readTemperature();
  float doAm = camBienNhietAm.readHumidity();
  if (isnan(nhietDo) || isnan(doAm)) { nhietDo = 28.5; doAm = 65.0; }

  int gasTho = analogRead(CHAN_GAS_KHOI);
  int gasPpm = map(gasTho, 0, 4095, 100, 5000);

  int airTho = analogRead(CHAN_KHONG_KHI);
  int coPpm = map(airTho, 0, 4095, 5, 120);
  int pm25 = map(airTho, 0, 4095, 12, 180);

  int waterTho = analogRead(CHAN_RO_NUOC);
  int mucRoNuoc = map(waterTho, 0, 4095, 0, 100);

  int ldrTho = analogRead(CHAN_ANH_SANG);
  int phanTramSang = constrain(map(ldrTho, 4095, 0, 0, 100), 0, 100);
  bool troiToi = (phanTramSang < NGUONG_TOI);

  bool coChuyenDong = (digitalRead(CHAN_PIR) == HIGH);
  bool cuaBiMo = (digitalRead(CHAN_CAM_BIEN_CUA) == HIGH);
  float khoangCachXe = docSieuAmBaiXe();
  bool baiXeCoXe = (khoangCachXe < NGUONG_CO_XE_CM);

  // 4. Logic An toàn PCCC, Chống trộm & Rò rỉ nước (Liên động tự động)
  bool baoChayGas = (gasTho >= NGUONG_GAS || nhietDo >= NGUONG_QUA_NHIET);
  bool oNhiemKhongKhi = (coPpm >= NGUONG_CO_PPM || pm25 >= NGUONG_PM25);
  bool roRiNuoc = (mucRoNuoc >= NGUONG_RO_NUOC);
  bool dotNhap = (cheDoVangNha && (coChuyenDong || cuaBiMo));

  // Liên động thiết bị:
  // - Chiếu sáng công cộng: chỉ bật khi TRỜI TỐI và CÓ NGƯỜI (LDR + PIR)
  if (tuDongHanhLang) {
    denHanhLang = (troiToi && coChuyenDong);
  }
  // - Quạt hút khói & Lọc khí: bật khi có Cháy/Gas hoặc Ô nhiễm CO/PM2.5
  if (tuDongQuat) {
    quatHutLocKhi = (baoChayGas || oNhiemKhongKhi);
  }
  // - Van Gas/Nước & Điện cục bộ: Bình thường cấp (HIGH); TỰ ĐỘNG NGẮT (LOW) nếu Cháy/Gas hoặc Rò nước
  bool capDienNuocAnToan = !(baoChayGas || roRiNuoc);

  // - Cửa thoát hiểm & Cửa chính: Tự động mở khóa (90 độ) nếu có Báo cháy/Rò Gas
  bool trangThaiCuaThucTe = (baoChayGas || cuaDangMo || suKienRFID);
  bool trangThaiBarieThucTe = (barieDangMo || suKienRFID);

  // 5. Điều khiển Còi & Đèn báo động Đỏ
  if (baoChayGas || dotNhap || roRiNuoc) {
    digitalWrite(CHAN_DEN_BAO_DONG, (millis() / 250) % 2 == 0 ? HIGH : LOW);
    if (baoChayGas) tone(CHAN_COI, 1200);
    else if (dotNhap) tone(CHAN_COI, 2200);
    else {
      if ((millis() / 400) % 2 == 0) tone(CHAN_COI, 800);
      else noTone(CHAN_COI);
    }
  } else if (suKienRFID && (millis() - thoiDiemRFID < 300)) {
    digitalWrite(CHAN_DEN_BAO_DONG, LOW);
    tone(CHAN_COI, 1800); // Tiếng bíp xác nhận thẻ RFID
  } else {
    digitalWrite(CHAN_DEN_BAO_DONG, LOW);
    noTone(CHAN_COI);
  }

  // 6. Tích lũy chỉ số Điện & Nước thông minh (Smart Metering)
  float taiDien = (denCanHo ? 0.002 : 0) + (quatHutLocKhi ? 0.004 : 0) + 0.001;
  if (capDienNuocAnToan) chiSoDienKwh += taiDien;
  chiSoNuocM3 += (roRiNuoc ? 0.025 : 0.001); // Rò nước làm lưu lượng tăng vọt bất thường

  // 7. Cập nhật LCD xoay vòng & ưu tiên cảnh báo
  if (millis() - thoiDiemLCD >= 1500) {
    thoiDiemLCD = millis();
    lcd.clear();
    if (baoChayGas) {
      lcd.setCursor(0, 0); lcd.print("!! PCCC KHAN CAP");
      lcd.setCursor(0, 1); lcd.print("NGAT VAN+MO CUA");
    } else if (dotNhap) {
      lcd.setCursor(0, 0); lcd.print("!! BAO DONG TROM");
      lcd.setCursor(0, 1); lcd.print("CO DOT NHAP !!!");
    } else if (roRiNuoc) {
      lcd.setCursor(0, 0); lcd.print("!! RO RI NUOC !!");
      lcd.setCursor(0, 1); lcd.print("DA KHOA VAN NUOC");
    } else if (suKienRFID) {
      lcd.setCursor(0, 0); lcd.print("RFID HOP LE");
      lcd.setCursor(0, 1); lcd.print("Thang may: T12");
    } else {
      if (trangLCD == 0) {
        lcd.setCursor(0, 0); lcd.print("T:" + String(nhietDo, 1) + "C H:" + String((int)doAm) + "%");
        lcd.setCursor(0, 1); lcd.print("Gas:" + String(gasPpm) + " CO:" + String(coPpm));
      } else if (trangLCD == 1) {
        lcd.setCursor(0, 0); lcd.print("PM:" + String(pm25) + " Sang:" + String(phanTramSang) + "%");
        lcd.setCursor(0, 1); lcd.print(baiXeCoXe ? "P-1204: CO XE" : "P-1204: TRONG");
      } else {
        lcd.setCursor(0, 0); lcd.print("Dien:" + String(chiSoDienKwh, 1) + "kWh");
        lcd.setCursor(0, 1); lcd.print("Nuoc:" + String(chiSoNuocM3, 2) + "m3");
      }
      trangLCD = (trangLCD + 1) % 3;
    }
  }

  // 8. Đồng bộ dữ liệu lên Backend mỗi 3 giây
  if (millis() - thoiDiemDongBo >= 3000) {
    thoiDiemDongBo = millis();

    StaticJsonDocument<768> doc;
    doc["apartmentId"] = MA_CAN_HO;
    doc["temperature"] = round(nhietDo * 10) / 10.0;
    doc["humidity"] = round(doAm * 10) / 10.0;
    doc["gasPpm"] = gasPpm;
    doc["coPpm"] = coPpm;
    doc["pm25"] = pm25;
    doc["waterLeakPercent"] = mucRoNuoc;
    doc["lightPercent"] = phanTramSang;
    doc["isDark"] = troiToi;
    doc["motionAlert"] = coChuyenDong;
    doc["doorSensorOpen"] = cuaBiMo;
    doc["parkingDistance"] = round(khoangCachXe);
    doc["parkingOccupied"] = baiXeCoXe;
    doc["electricityKwh"] = round(chiSoDienKwh * 100) / 100.0;
    doc["waterM3"] = round(chiSoNuocM3 * 100) / 100.0;
    doc["gasAlert"] = (gasTho >= NGUONG_GAS);
    doc["tempAlert"] = (nhietDo >= NGUONG_QUA_NHIET);
    doc["airAlert"] = oNhiemKhongKhi;
    doc["waterAlert"] = roRiNuoc;
    doc["intruderAlert"] = dotNhap;
    doc["rfidTapped"] = suKienRFID;
    doc["valveOpen"] = capDienNuocAnToan;

    String jsonOut;
    serializeJson(doc, jsonOut);
    Serial.println("[IOT DATA] " + jsonOut);

    if (DUNG_CLOUD_API && WiFi.status() == WL_CONNECTED) {
      guiDuLieuLenCloud(jsonOut);
      nhanLenhTuCloud();
    }
  }

  // 9. Xuất tín hiệu ra phần cứng
  digitalWrite(CHAN_DEN_CAN_HO, (denCanHo && capDienNuocAnToan) ? HIGH : LOW);
  digitalWrite(CHAN_DEN_HANH_LANG, denHanhLang ? HIGH : LOW);
  digitalWrite(CHAN_QUAT_LOC_KHI, quatHutLocKhi ? HIGH : LOW);
  digitalWrite(CHAN_VAN_DIEN_NUOC, capDienNuocAnToan ? HIGH : LOW);
  servoCua.write(trangThaiCuaThucTe ? 90 : 0);
  servoBarie.write(trangThaiBarieThucTe ? 90 : 0);

  delay(80);
}

void guiDuLieuLenCloud(String jsonOut) {
  HTTPClient http;
  http.setTimeout(3000);
  http.begin(String(DIA_CHI_SERVER) + "/sensors");
  http.addHeader("Content-Type", "application/json");
  http.POST(jsonOut);
  http.end();
}

void nhanLenhTuCloud() {
  HTTPClient http;
  http.setTimeout(3000);
  http.begin(String(DIA_CHI_SERVER) + "/devices/" + String(MA_CAN_HO));
  if (http.GET() == 200) {
    StaticJsonDocument<512> doc;
    if (!deserializeJson(doc, http.getString())) {
      denCanHo = doc["livingRoomLight"] | false;
      cuaDangMo = doc["doorUnlocked"] | false;
      barieDangMo = doc["barrierOpen"] | false;
      cheDoVangNha = doc["awayMode"] | false;
      tuDongHanhLang = doc["autoCorridor"] | true;
      tuDongQuat = doc["autoFan"] | true;
      if (!tuDongHanhLang) denHanhLang = doc["corridorLight"] | false;
      if (!tuDongQuat) quatHutLocKhi = doc["fanOn"] | false;
    }
  }
  http.end();
}

