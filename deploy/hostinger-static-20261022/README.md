# Colégio Ética — adaptador estático para avaliação no Web App

Estado: preparado localmente. Não implantado. O contrato do Web App remoto ainda não foi confirmado.

Esta derivada conserva os 57 arquivos estáticos aprovados de `cpa-link-20261022` sem recompilar Vite. Não contém servidor, bibliotecas, fontes originais do site, credenciais ou banco de dados. O `site/` é a entrada imutável; `dist/` é a saída de publicação gerada por cópia.

## Contrato local

- Runtime pretendido: Node.js 22, declarado em `package.json` e `.nvmrc`.
- Comando de build: `npm run build` ou `node scripts/build.mjs`.
- Diretório de saída: `dist`.
- Dependências de produção e de desenvolvimento: zero. O lockfile v3 contém somente o projeto raiz.
- Comando start: não existe. Este pacote depende de hospedagem estática do diretório de saída; não pode ser tratado como processo Node persistente.
- `site-manifest.json`: 57 caminhos, tamanhos e SHA-256 do artefato aprovado, com hash do próprio manifesto fixado no adaptador.

O build valida todas as entradas antes de gerar a saída, rejeita links simbólicos, arquivos especiais, caminhos não normalizados ou fora do inventário, e confirma tamanho e SHA-256 de cada arquivo. Não segue links nem carrega configurações externas. Não usa Vite, npm install, rede, Git ou arquivos de outras releases.

Uma saída já existente é aceita somente se cada arquivo presente pertencer ao inventário e tiver o hash aprovado. O build cria os arquivos faltantes com exclusividade; não limpa diretórios, apaga conteúdo ou sobrescreve arquivos divergentes. Se recusar uma saída antiga, inspecionar a divergência e usar um diretório de trabalho novo; não contornar a recusa com exclusões automáticas.

## Antes de qualquer implantação

O fluxo principal deve conferir no painel se o Web App existente aceita Node 22, build por cópia e publicação estática de `dist`, sem exigir um processo/start. Se exigir servidor, este adaptador não atende esse contrato e não deve ser publicado como se atendesse. Não alterar domínio, DNS, e-mail, aplicação PHP ou associação entre sites para contornar essa pendência.

Preservar a revisão e a configuração anteriores da aplicação como reversão antes de publicar. O artefato estático aprovado contém o destino externo do CPA Escolar Manager; ele não migra nem executa o legado PHP ou os bancos da escola.

## Pacote do projeto

O ZIP do projeto seleciona somente `package.json`, `package-lock.json`, `.nvmrc`, este README, `site-manifest.json`, `scripts/build.mjs` e os 57 arquivos de `site/`. Não inclui `dist/` duplicado, node_modules, symlinks, fontes React/TypeScript originais, arquivos `.env`, SQL, backups, relatórios ou outros ZIPs.

O ZIP completo estático de origem continua preservado: `c1aea21ea0d274b00941a67d05faf79fc490f782e0d93a011292d8aa64bdcd0b`. O conteúdo de `site/` e `dist/` deve continuar byte a byte idêntico a seus 57 membros.

Os resultados locais e o inventário do ZIP serão registrados separadamente nesta pasta. Não confundir esses testes com execução em Node 22 remoto, implantação, HTTPS do domínio final, aceite visual ou conclusão da migração.

## Verificação local realizada

O build copiou os 57 arquivos e uma segunda execução copiou zero arquivos. Os 57 SHA-256 de `site/` e de `dist/` conferiram com a release aprovada, totalizando 18.472.270 bytes.

Oito testes negativos recusaram: symlink na raiz de entrada, symlink em arquivo de entrada, manifesto alterado com caminho `..`, arquivo extra na entrada, conteúdo de entrada corrompido, symlink na saída, arquivo extra na saída e arquivo de saída divergente. As duas saídas divergentes foram preservadas; as fixtures temporárias próprias foram removidas após a verificação.

Esses testes executaram no runtime local disponível Node v24.19.0. O projeto declara Node 22 e usa apenas APIs nativas disponíveis nessa linha, mas não houve execução efetiva em Node 22 nesta preparação. A seleção e execução em Node 22 na aplicação remota permanecem parte da conferência do fluxo principal.
