# Grimoire — protótipo
Interface estática mobile-first em português, com temas Luna/Helios, agenda semanal, missões recorrentes, progressão, conquistas, histórico e exportação JSON. Sem bibliotecas externas.

## Teste local
Abra index.html no navegador ou execute:
```sh
python3 -m http.server 8080
```
Acesse http://localhost:8080.

## GitHub Pages
Copie os arquivos desta pasta para a raiz de um repositório. Nas configurações do repositório, escolha Pages > Deploy from a branch > main > /(root). Não há servidor para executar, nem dependências para instalar. Os arquivos podem ficar públicos; nenhum dado pessoal real está embutido.

## Dados e limites
O protótipo usa localStorage por navegador/origem. A rotina inicial contém apenas dados fictícios editáveis (remova e crie missões). SP, XP e ranks são regras provisórias exclusivas da demonstração visual, não substituem as regras documentadas em DESIGN.md e ARCHITECTURE.md: 10 XP/SP; High Rank a partir de 1.000 XP, Master a partir de 5.000 XP. Sem gasto de SP nesta versão. O histórico de missões removidas é preservado. A exportação gera JSON; importação, autenticação, servidor, sincronização, PWA instalável e notificações ainda não foram implementados. Não use para dados pessoais sensíveis em dispositivo compartilhado. Nenhum dado é enviado ao GitHub. O armazenamento pode ser apagado pelo navegador.
