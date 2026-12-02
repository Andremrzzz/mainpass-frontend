/* -------------------------------------------------------------------------- */
/*  Máscaras e validações de documentos / contato                             */
/* -------------------------------------------------------------------------- */

export const onlyDigits = (v = '') => String(v).replace(/\D/g, '');

// Formata enquanto digita: 123.456.789-01
export const formatCpf = (value) => {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
};

// Formata enquanto digita: (11) 98765-4321
export const formatPhone = (value) => {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

// Aceita qualquer CPF com 11 dígitos (apresentação/testes: sem cálculo dos dígitos verificadores)
export const isValidCpf = (raw) => onlyDigits(raw).length === 11;

export const isValidEmail = (v = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

// Texto em minúsculas e sem acentos (buscas)
export const normalizeText = (s = '') =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

// Aceita qualquer sequência de 8 a 11 dígitos (apresentação/testes: sem validar DDD)
export const isValidPhone = (raw) => {
  const n = onlyDigits(raw).length;
  return n >= 8 && n <= 11;
};
