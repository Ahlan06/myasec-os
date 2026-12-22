// The only requests of the lab. Each one goes straight from the browser to a public service, when asked.
async function json(url, signal, headers) {
  const answer = await fetch(url, { signal, headers, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!answer.ok) throw Object.assign(new Error(`HTTP ${answer.status}`), { status: answer.status });
  return answer.json();
}

export const TYPES = { A: 1, NS: 2, CNAME: 5, SOA: 6, PTR: 12, MX: 15, TXT: 16, AAAA: 28, SRV: 33, DS: 43, DNSKEY: 48, HTTPS: 65, CAA: 257 };
export const CODES = { 0: "NOERROR", 1: "FORMERR", 2: "SERVFAIL", 3: "NXDOMAIN", 5: "REFUSED" };

// DNS over HTTPS. A second service answers when the first cannot be reached.
export async function dns(name, type, signal) {
  const query = `name=${encodeURIComponent(name)}&type=${type}`;
  try {
    return { server: "dns.google", ...await json(`https://dns.google/resolve?${query}`, signal) };
  } catch (error) {
    if (signal?.aborted || error.status) throw error;
    return { server: "cloudflare-dns.com", ...await json(`https://cloudflare-dns.com/dns-query?${query}`, signal, { accept: "application/dns-json" }) };
  }
}

// RDAP replaces the old whois protocol. rdap.org sends each question to the right registry.
export const rdap = (kind, value, signal) => json(`https://rdap.org/${kind}/${encodeURIComponent(value)}`, signal);

export async function wiki(words, lang, signal) {
  const found = await json(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=12&srsearch=${encodeURIComponent(words)}`, signal);
  return found.query.search.map(item => ({
    title: item.title, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(item.title.replaceAll(" ", "_"))}`,
    text: new DOMParser().parseFromString(item.snippet, "text/html").body.textContent
  }));
}
