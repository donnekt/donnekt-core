export function formatPrice(amount, currency = "RWF") {
  return `${Number(amount).toLocaleString("en-RW")} ${currency}`;
}

export function formatDate(date, locale = "en-RW") {
  return new Date(date).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function generateUid(prefix = "IC") {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let uid = prefix;
  for (let i = 0; i < 8; i++) {
    uid += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return uid;
}

export function paginate({ limit, offset, total, data }) {
  return {
    data,
    pagination: {
      limit: Number(limit),
      offset: Number(offset),
      total: Number(total),
      hasMore: Number(offset) + Number(limit) < Number(total),
    },
  };
}

export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
