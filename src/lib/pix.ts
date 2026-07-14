function tlv(id: string, value: string) {
  return id + String(value.length).padStart(2, "0") + value;
}

export function crc16(s: string): string {
  let crc = 0xffff;
  for (const ch of s) {
    crc ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function pixPayload({
  key,
  name,
  city,
  amountCents,
  txid = "***",
}: {
  key: string;
  name: string;
  city: string;
  amountCents?: number;
  txid?: string;
}): string {
  let p =
    tlv("00", "01") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", key)) +
    tlv("52", "0000") +
    tlv("53", "986");
  if (amountCents) p += tlv("54", (amountCents / 100).toFixed(2));
  p +=
    tlv("58", "BR") +
    tlv("59", name.slice(0, 25)) +
    tlv("60", city.slice(0, 15)) +
    tlv("62", tlv("05", txid)) +
    "6304";
  return p + crc16(p);
}
