# Grimoire — protótipo
Interface estática mobile-first em português, com temas Luna/Helios, agenda semanal, missões recorrentes, progressão, conquistas, histórico e backups JSON. Sem bibliotecas externas.

## Teste local
Abra index.html no navegador ou execute:
```sh
python3 -m http.server 8080
```
Acesse http://localhost:8080.

## GitHub Pages
Copie os arquivos desta pasta para a raiz de um repositório. Nas configurações do repositório, escolha Pages > Deploy from a branch > main > /(root). Não há servidor para executar, nem dependências para instalar. Os arquivos podem ficar públicos; nenhum dado pessoal real está embutido.

## Dados e limites
O protótipo usa localStorage por navegador/origem. A rotina inicial contém apenas dados fictícios editáveis (remova e crie missões). SP, XP e ranks são regras provisórias exclusivas da demonstração visual, não substituem as regras documentadas em DESIGN.md e ARCHITECTURE.md: 10 XP/SP; High Rank a partir de 1.000 XP, Master a partir de 5.000 XP. Sem gasto de SP nesta versão. O histórico de missões removidas é preservado. Em Histórico → Importar ou Exportar, use o JSON para transferir missões, histórico e tema entre navegadores. A importação substitui os dados atuais após confirmação. Não use para dados pessoais sensíveis em dispositivo compartilhado. Nenhum dado é enviado ao GitHub. O armazenamento pode ser apagado pelo navegador.

## Interface v0.2
- Navegação inferior fixa em sua própria linha de layout no mobile; apenas o conteúdo principal rola.
- A aba Maestria mostra o octógono dos oito atributos G.R.I.M.O.I.R.E., com escala e valores reais da demonstração. Cada missão registra um atributo principal; os registros antigos usam a categoria como fallback. O XP de atributo equivale provisoriamente aos SP da missão, sem alterar os critérios definitivos de DESIGN.md.
- Aba Conquistas independente, com exemplos de conquistas únicas e seis graus progressivos.
- Transições entre abas, conclusão de missão, preenchimento do gráfico e barras, com respeito a prefers-reduced-motion.
- Teste de lógica sem dependências: `node tests/web-prototype-smoke.cjs`. O teste usa uma simulação de DOM, não substitui a verificação visual em navegador móvel.

## v0.3
Mobile touch targets and calendar layout refined. GitHub Pages supports an installable shell; the optional self-hosted server, ARM64 container and client prototypes are documented in [SELF_HOSTED.md](SELF_HOSTED.md). The current state is synchronized using optimistic revisions; manual backup restore is supported.
