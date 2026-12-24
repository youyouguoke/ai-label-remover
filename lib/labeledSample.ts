// Builds the sample image in code when /samples/labeled-photo.jpg cannot be
// fetched: a minimal valid baseline JPEG carrying the metadata blocks the
// tool looks for (APP0 JFIF, APP1 EXIF, APP1 XMP with a C2PA pointer,
// APP11 JUMBF, APP13 IPTC, COM comment) around a tiny 8x8 gray frame.

function segment(marker: number, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(payload.length + 4);
  out[0] = 0xff;
  out[1] = marker;
  out[2] = ((payload.length + 2) >> 8) & 0xff;
  out[3] = (payload.length + 2) & 0xff;
  out.set(payload, 4);
  return out;
}

function ascii(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

function u8(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const EXIF_PAYLOAD = ascii(
  "Exif\0\0II*\0\x08\0\0\0\0Make=Generative Studio v2; Model=Generative AI Model; Software=DreamDiffuser 3.1",
);

const XMP_PAYLOAD = ascii(
  "http://ns.adobe.com/xap/1.0/\0" +
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
    '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:c2pa="urn:c2pa:">' +
    "<dc:title>Labeled sample photo</dc:title><dc:description>Generated with an AI model</dc:description>" +
    "<xmp:CreatorTool>DreamDiffuser 3.1</xmp:CreatorTool>" +
    "<c2pa:manifest>urn:gnu:jumbf:c2pa.contentcredentials</c2pa:manifest>" +
    "</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end=\"w\"?>",
);

const JUMBF_PAYLOAD = ascii(
  "JUMBF0\0c2pa.actions[0]=trainedAlgorithmicMedia; urn:gnu:jumbf content credentials store",
);

const IPTC_PAYLOAD = ascii(
  "Photoshop 3.0\0" +
    "8BIM\x04\x04\0\0\0\0\x00\x18" +
    "\x1c\x02\x05\x00\x0dGenerative AI Model" +
    "\x1c\x02\x19\x00\x1dAI-generated image, trainedAlgorithmicMedia",
);

const COMMENT_PAYLOAD = ascii("Made with Generative Studio v2 - AI-generated image");

const DQT = u8([
  new Uint8Array([0x00]),
  new Uint8Array(64).fill(0x10),
]);

const SOF0 = new Uint8Array([
  0x08, // precision
  0x00, 0x08, // height
  0x00, 0x08, // width
  0x01, // one component
  0x01, 0x11, 0x00, // id, sampling, quant table
]);

// Standard baseline JPEG Huffman tables (luminance).
const DC_BITS = new Uint8Array([0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
const DC_VALUES = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
const AC_BITS = new Uint8Array([0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d]);
const AC_VALUES = new Uint8Array([
  0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07,
  0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0,
  0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18, 0x19, 0x1a, 0x25, 0x26, 0x27, 0x28,
  0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49,
  0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69,
  0x6a, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
  0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7,
  0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3, 0xc4, 0xc5,
  0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2,
  0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8,
  0xf9, 0xfa,
]);

function dht(classId: number, bits: Uint8Array, values: Uint8Array): Uint8Array {
  const head = new Uint8Array([classId]);
  const counts = new Uint8Array(16);
  counts.set(bits);
  return u8([head, counts, values]);
}

const SOS = u8([
  ascii("\x01\x01\x00\x00\x3f\x00"),
  new Uint8Array([0x2b]), // DC diff 0 ("00") + EOB ("1010"), padded with 1s
]);

export function buildLabeledJpeg(): Uint8Array<ArrayBuffer> {
  return u8([
    new Uint8Array([0xff, 0xd8]), // SOI
    segment(0xe0, ascii("JFIF\0\x01\x01\x00\x00\x01\x00\x01\0\0\0\0")), // APP0 JFIF
    segment(0xe1, EXIF_PAYLOAD), // APP1 EXIF
    segment(0xe1, XMP_PAYLOAD), // APP1 XMP + C2PA pointer
    segment(0xeb, JUMBF_PAYLOAD), // APP11 JUMBF (C2PA Content Credentials)
    segment(0xed, IPTC_PAYLOAD), // APP13 IPTC
    segment(0xfe, COMMENT_PAYLOAD), // COM
    segment(0xdb, DQT), // DQT
    segment(0xc0, SOF0), // SOF0
    segment(0xc4, dht(0x00, DC_BITS, DC_VALUES)), // DHT DC
    segment(0xc4, dht(0x10, AC_BITS, AC_VALUES)), // DHT AC
    new Uint8Array([0xff, 0xda, 0x00, 0x08]), // SOS marker + header length (entropy data is not counted)
    SOS, // SOS header bytes + entropy data
    new Uint8Array([0xff, 0xd9]), // EOI
  ]);
}
