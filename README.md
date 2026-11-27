# Izanagi — Investigador de Processos & PDFs (v4.7.2)

Extensão Chrome (Manifest V3) para extração automática de dados cadastrais, leitura de certidões/PDFs (PDF.js + OCR local via Tesseract) e análise de autos em portais judiciais brasileiros (`.jus.br`), **Jusbrasil BGC**, **Juspro** e **Escavador**.

## Principais recursos
- **Extração estruturada (`parser.js`):** CPF/CNPJ validados, nome da mãe e do pai, RG, data de nascimento, endereço, telefone, e-mail, processo principal e regras operacionais.
- **Velvet (`escrivao.js`):** identificação de crimes/artigos, decisões (condenação, absolvição, extinção, arquivamento, baixa, suspensão), juízo/vara, rascunho pronto e processos apensos/relacionados — incluindo conversor multi-TJ de numeração antiga para CNJ.
- **Adapters multi-tribunal (`adapters.js` + `interceptor.js`):** e-SAJ, PJe 1.x/2.x, eproc, Projudi, SEEU, TJRJ, TJPA, TJMT, TJMA, TJDFT, TRT-5, Jusbrasil BGC e Juspro.
- **OCR local offline (`ocr/ocr.js`):** processamento cirúrgico em 220 DPI com pré-processamento de contraste/marca d'água e desligamento automático após ociosidade.
- **Vínculos de sessão (`background.js`):** cruzamento local em `chrome.storage.session` entre processos abertos na mesma sessão.
- **HUD Persona 4 Golden / Velvet Room (`content.js` + `styles.css`):** painel flutuante em Shadow DOM que alterna entre o tema amarelo P4G (**Dados**) e o tema azul royal (**Velvet**).

## Instalação (Chrome / Edge)
1. Abra `chrome://extensions` no navegador.
2. Ative o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e selecione a pasta `izanagi/`.

## Estrutura
```text
izanagi/          # Código-fonte da extensão MV3 (carregue esta pasta no Chrome)
├── manifest.json
├── background.js
├── interceptor.js
├── adapters.js
├── parser.js
├── escrivao.js
├── content.js
├── minigame.js
├── popup.html / popup.js
├── styles.css / page.css
└── ocr/          # Motor offscreen Tesseract + PDF.js
```
