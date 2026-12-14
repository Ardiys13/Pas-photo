const MAX_IMAGE_BYTES = 1_150_000;

function decodeImage(value, field) {
  if (typeof value !== "string") throw new Error(field + " tidak valid.");
  const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error(field + " harus berupa JPG, PNG, atau WEBP.");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(field + " terlalu besar. Pilih foto yang lebih kecil.");
  }
  return { bytes, mime: match[1], ext: match[1] === "image/png" ? "png" : match[1] === "image/webp" ? "webp" : "jpg" };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan metode POST." });
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    return res.status(503).json({
      error: "Cloudflare belum dikonfigurasi. Pasang CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN di Vercel Environment Variables."
    });
  }

  try {
    const body = req.body || {};
    const source = decodeImage(body.image, "Foto sumber");
    const form = new FormData();
    form.append("prompt", String(body.prompt || "Create a professional studio passport portrait. Keep the same person and identity from input_image_0.").slice(0, 12000));
    form.append("input_image_0", new Blob([source.bytes], { type: source.mime }), "foto-sumber." + source.ext);

    if (body.referenceImage) {
      const reference = decodeImage(body.referenceImage, "Foto referensi");
      form.append("input_image_1", new Blob([reference.bytes], { type: reference.mime }), "foto-referensi." + reference.ext);
    }
    form.append("width", "768");
    form.append("height", "1024");
    form.append("guidance", "4");

    const endpoint = "https://api.cloudflare.com/client/v4/accounts/" +
      encodeURIComponent(accountId) + "/ai/run/@cf/black-forest-labs/flux-2-klein-9b";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: form
    });

    const contentType = response.headers.get("content-type") || "";
    let imageBytes;
    if (contentType.includes("application/json")) {
      const result = await response.json();
      if (!response.ok || result.success === false) {
        const message = result.errors?.map(e => e.message).filter(Boolean).join("; ") ||
          result.error || "Cloudflare AI gagal memproses foto.";
        return res.status(response.status >= 500 ? 502 : response.status).json({ error: message });
      }
      const encoded = result.result?.image;
      if (!encoded) return res.status(502).json({ error: "Cloudflare tidak mengembalikan gambar." });
      imageBytes = Buffer.from(encoded, "base64");
    } else {
      if (!response.ok) {
        const message = await response.text();
        return res.status(response.status >= 500 ? 502 : response.status).json({ error: message || "Cloudflare AI gagal." });
      }
      imageBytes = Buffer.from(await response.arrayBuffer());
    }

    return res.status(200).json({
      image: "data:image/png;base64," + imageBytes.toString("base64"),
      model: "@cf/black-forest-labs/flux-2-klein-9b"
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Terjadi kesalahan saat memproses foto." });
  }
};
