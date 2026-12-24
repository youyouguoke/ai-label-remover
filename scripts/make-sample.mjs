// Builds public/samples/labeled-photo.jpg — a small real JPEG carrying the
// metadata blocks the remover looks for (EXIF, XMP, JUMBF/C2PA, comment).
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const body = await sharp({
  create: { width: 320, height: 240, channels: 3, background: { r: 122, g: 138, b: 160 } },
})
  .jpeg({ quality: 80 })
  .toBuffer();

function segment(marker, payload) {
  const head = Buffer.alloc(4);
  head.writeUInt16BE(marker, 0);
  head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
}

const exifPayload = Buffer.from(
  "Exif\0\0II*\0\x08\0\0\0\0\0" +
    "Make=Generative Studio v2; Model=text-to-image; Software=DreamDiffuser 3.1",
  "latin1",
);

const xmpPacket =
  "<?xpacket begin='\uFEFF' id='W5M0MpCehiHzreSzNTczkc9d'?>" +
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">' +
  "<dc:title>Labeled sample photo</dc:title><dc:description>Generated with an AI model</dc:description>" +
  '<xmp:CreatorTool>DreamDiffuser 3.1</xmp:CreatorTool></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
const xmpPayload = Buffer.concat([
  Buffer.from("http://ns.adobe.com/xap/1.0/\0", "latin1"),
  Buffer.from(xmpPacket, "utf8"),
]);

const jumbfPayload = Buffer.concat([
  Buffer.from("JUMBF0\0", "latin1"),
  Buffer.from("c2pa.actions[0]=trainedAlgorithmicMedia", "latin1"),
]);

const commentPayload = Buffer.from("Made with Generative Studio v2 - AI-generated image", "latin1");

const out = Buffer.concat([
  Buffer.from([0xff, 0xd8]),
  segment(0xffe1, exifPayload),
  segment(0xffe1, xmpPayload),
  segment(0xffeb, jumbfPayload),
  segment(0xfffe, commentPayload),
  body.subarray(2),
]);

mkdirSync("public/samples", { recursive: true });
writeFileSync("public/samples/labeled-photo.jpg", out);
console.log(`wrote public/samples/labeled-photo.jpg (${out.length} bytes)`);
