import { levenshtein } from './levenshtein.js';
import { defangText } from './sanitize.js';
import type { RuleSpan, TriggeredRule } from './types.js';

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
]);

const RISKY_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'click', 'zip', 'mov', 'work', 'support', 'buzz',
]);

const KNOWN_BRANDS = [
  'paypal',
  'microsoft',
  'google',
  'apple',
  'amazon',
  'netflix',
  'univ-portal',
  'university',
  'chase',
  'wellsfargo',
  'dropbox',
  'github',
];

const AUTH_PATH_KEYWORDS = /(login|signin|verify|secure|update|auth|password|confirm|billing)/i;
const REDIRECT_PARAM_KEYS = new Set(['next', 'redirect', 'url', 'goto', 'return', 'dest', 'continue', 'target']);

interface ExtractedUrl {
  raw: string;
  defanged: string;
  span?: RuleSpan;
}

export function extractUrls(redactedText: string, displayText: string): ExtractedUrl[] {
  const results: ExtractedUrl[] = [];
  const urlRegex = /\b(?:https?:\/\/[^\s<>"{}|\\^`[\]]+|(?:javascript|data):[^\s<>"{}|\\^`[\]]+)/gi;
  let searchFrom = 0;

  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(redactedText)) !== null) {
    const raw = match[0].replace(/[.,;!?)]+$/, '');
    const defanged = defangText(raw);
    const idx = displayText.indexOf(defanged, searchFrom);
    const span = idx !== -1 ? { start: idx, end: idx + defanged.length } : undefined;
    if (idx !== -1) searchFrom = idx + defanged.length;
    results.push({ raw, defanged, span });
  }

  return results;
}

function getRegistrableBase(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts[0] ?? hostname;
  // Handle synthetic reserved domains like *.example.test
  if (parts.length >= 3 && parts[parts.length - 1] === 'test' && parts[parts.length - 2] === 'example') {
    return parts[parts.length - 3];
  }
  return parts[parts.length - 2];
}

export function runUrlRules(redactedText: string, displayText: string): TriggeredRule[] {
  const urls = extractUrls(redactedText, displayText);
  const triggered = new Map<string, TriggeredRule>();

  const addRule = (rule: TriggeredRule) => {
    if (!triggered.has(rule.id)) {
      triggered.set(rule.id, rule);
    }
  };

  for (const { raw, defanged, span } of urls) {
    // 1. Dangerous schemes: javascript: / data:
    if (/^(javascript|data):/i.test(raw)) {
      addRule({
        id: 'url_dangerous_scheme',
        category: 'url',
        severity: 'high',
        points: 60,
        title: 'Executable or data URI scheme',
        explanation: 'Links using javascript: or data: can execute scripts or render spoofed content directly in the browser.',
        evidence: defanged,
        span,
      });
      continue;
    }

    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      continue;
    }

    const hostname = parsed.hostname.toLowerCase();
    const labels = hostname.split('.').filter(Boolean);
    const tld = labels[labels.length - 1] ?? '';

    // 2. Non-HTTPS
    if (parsed.protocol === 'http:') {
      addRule({
        id: 'url_non_https',
        category: 'url',
        severity: 'medium',
        points: 15,
        title: 'Unencrypted HTTP link',
        explanation: 'Legitimate login or account portals use HTTPS; plain HTTP sends data unencrypted.',
        evidence: defanged,
        span,
      });
    }

    // 3. IP address host
    const isIpv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
    const isIpv6 = hostname.startsWith('[') && hostname.endsWith(']');
    if (isIpv4 || isIpv6) {
      addRule({
        id: 'url_ip_host',
        category: 'url',
        severity: 'high',
        points: 30,
        title: 'Raw IP address instead of domain name',
        explanation: 'Phishing links sometimes use raw IP addresses to evade domain-based checks.',
        evidence: defanged,
        span,
      });
    }

    // 4. Punycode / mixed-script lookalike
    if (hostname.includes('xn--') || /[^\x20-\x7E]/.test(hostname)) {
      addRule({
        id: 'url_punycode',
        category: 'url',
        severity: 'high',
        points: 35,
        title: 'Punycode or non-ASCII lookalike domain',
        explanation: 'Internationalized domains (xn--) can disguise lookalike characters to mimic trusted brands.',
        evidence: defanged,
        span,
      });
    }

    // 5. @ symbol in URL (userinfo trick)
    if (parsed.username || parsed.password || raw.includes('@')) {
      addRule({
        id: 'url_at_symbol',
        category: 'url',
        severity: 'high',
        points: 35,
        title: 'Embedded @ symbol in URL',
        explanation: 'Browsers ignore everything before @ in a URL authority, masking the real destination host.',
        evidence: defanged,
        span,
      });
    }

    // 6. Many subdomains
    if (labels.length >= 4) {
      addRule({
        id: 'url_many_subdomains',
        category: 'url',
        severity: 'medium',
        points: 15,
        title: 'Excessive subdomains',
        explanation: 'Multiple nested subdomains are often used to push the true domain name out of view.',
        evidence: defanged,
        span,
      });
    }

    // 7. Very long URL
    if (raw.length > 90) {
      addRule({
        id: 'url_long',
        category: 'url',
        severity: 'low',
        points: 10,
        title: 'Unusually long URL',
        explanation: 'Very long URLs can hide suspicious parameters or redirect targets.',
        evidence: defanged,
        span,
      });
    }

    // 8. Excessive hyphens in hostname
    const hyphenCount = (hostname.match(/-/g) ?? []).length;
    if (hyphenCount >= 2) {
      addRule({
        id: 'url_excessive_hyphens',
        category: 'url',
        severity: 'low',
        points: 10,
        title: 'Multiple hyphens in domain',
        explanation: 'Domains with several hyphens (e.g. secure-login-portal) are common in disposable phishing sites.',
        evidence: defanged,
        span,
      });
    }

    // 9. URL shortener
    if (SHORTENER_DOMAINS.has(hostname)) {
      addRule({
        id: 'url_shortener',
        category: 'url',
        severity: 'medium',
        points: 30,
        title: 'URL shortener hides destination',
        explanation: 'Shortened links obscure the final destination domain until clicked.',
        evidence: defanged,
        span,
      });
    }

    // 10. Risky TLD
    if (RISKY_TLDS.has(tld)) {
      addRule({
        id: 'url_risky_tld',
        category: 'url',
        severity: 'medium',
        points: 20,
        title: `Higher-risk top-level domain (.${tld})`,
        explanation: `The .${tld} TLD is frequently abused for low-cost throwaway phishing domains.`,
        evidence: defanged,
        span,
      });
    }

    // 11. Non-standard port
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      addRule({
        id: 'url_non_standard_port',
        category: 'url',
        severity: 'medium',
        points: 20,
        title: `Non-standard port (:${parsed.port})`,
        explanation: 'Legitimate public websites rarely require non-standard ports.',
        evidence: defanged,
        span,
      });
    }

    // 12. Brand name in subdomain or path on unrelated domain
    const registrableBase = getRegistrableBase(hostname);
    const subdomainPart = labels.slice(0, -2).join('.');
    const pathPart = parsed.pathname.toLowerCase();
    for (const brand of KNOWN_BRANDS) {
      const inSubdomainOrPath = subdomainPart.includes(brand) || pathPart.includes(brand);
      if (inSubdomainOrPath && registrableBase !== brand) {
        addRule({
          id: 'url_brand_in_subdomain',
          category: 'url',
          severity: 'high',
          points: 25,
          title: 'Brand name placed in subdomain or path',
          explanation: `The URL includes "${brand}" outside the main domain, a common spoofing technique.`,
          evidence: defanged,
          span,
        });
        break;
      }
    }

    // 13. Lookalike brand (Levenshtein distance 1-2 on domain labels and hyphenated tokens)
    const domainTokens = labels.flatMap((l) => l.split('-'));
    for (const token of domainTokens) {
      if (token.length < 4 || token === 'example' || token === 'test') continue;
      for (const brand of KNOWN_BRANDS) {
        if (token === brand) continue;
        const dist = levenshtein(token, brand);
        if (dist > 0 && dist <= 2) {
          addRule({
            id: 'url_lookalike_brand',
            category: 'url',
            severity: 'high',
            points: 30,
            title: 'Lookalike domain spelling',
            explanation: `Domain segment "${token}" closely resembles "${brand}" (typosquatting).`,
            evidence: defanged,
            span,
          });
          break;
        }
      }
    }

    // 14. Auth/login keywords in path
    if (AUTH_PATH_KEYWORDS.test(parsed.pathname)) {
      addRule({
        id: 'url_auth_path',
        category: 'url',
        severity: 'medium',
        points: 15,
        title: 'Credential/verification keywords in URL path',
        explanation: 'The URL path targets login, verification, or billing actions.',
        evidence: defanged,
        span,
      });
    }

    // 15. Percent-encoded obfuscation
    const pctMatches = raw.match(/%[0-9a-f]{2}/gi) ?? [];
    if (pctMatches.length >= 3) {
      addRule({
        id: 'url_percent_obfuscation',
        category: 'url',
        severity: 'medium',
        points: 15,
        title: 'Percent-encoded URL obfuscation',
        explanation: 'Repeated %XX encoding can disguise characters or paths in a link.',
        evidence: defanged,
        span,
      });
    }

    // 16. Redirect parameters containing another URL
    for (const [key, value] of parsed.searchParams.entries()) {
      if (REDIRECT_PARAM_KEYS.has(key.toLowerCase()) && /^(https?:)?\/\//i.test(value)) {
        addRule({
          id: 'url_redirect_param',
          category: 'url',
          severity: 'medium',
          points: 30,
          title: 'Open-redirect query parameter',
          explanation: `The "${key}" parameter embeds another URL, which can bounce users to an untrusted site.`,
          evidence: defanged,
          span,
        });
        break;
      }
    }
  }

  return Array.from(triggered.values());
}
