# Tupinicode · Landing "Simulações Web"

Landing page do curso das fichas de aula, no padrão do Design Guide V6.

```
index.html                  conteúdo (todas as seções)
assets/css/tupinicode.css   estilos, escopados em .tc-landing
assets/js/tupinicode.js     animações e simulações em canvas (JS puro, sem dependências)
assets/img/                 logos recortados do Design Guide
```

Para ver localmente: `python3 -m http.server 8765` e abrir http://127.0.0.1:8765

## Pensado para WordPress

- **Sem build**: HTML + CSS + JS puros. Não precisa de Node nem de bundler.
- **Escopado**: variáveis CSS, reset e estilos vivem dentro de `.tc-landing`, com o reset em `:where()` (especificidade zero), então não briga com o tema.
- **Prefixo `tc-`** em todas as classes; o JS só age por atributos `data-tc-*` e fica dentro de uma IIFE (nenhuma variável global).
- **Fontes** (Silkscreen, Inter, JetBrains Mono) via Google Fonts.

Caminho sugerido para levar a um tema:

1. Copiar `assets/` para dentro do tema.
2. Criar um template de página (`page-tupinicode.php`) com o conteúdo de `<div class="tc-landing">…</div>`, trocando `assets/img/...` por `<?php echo get_theme_file_uri('assets/img/...'); ?>`.
3. No `functions.php`, carregar só nesse template:

```php
add_action('wp_enqueue_scripts', function () {
    if (!is_page_template('page-tupinicode.php')) return;
    wp_enqueue_style('tc-fonts', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&family=Silkscreen:wght@400;700&display=swap', [], null);
    wp_enqueue_style('tupinicode', get_theme_file_uri('assets/css/tupinicode.css'), ['tc-fonts'], '1.0');
    wp_enqueue_script('tupinicode', get_theme_file_uri('assets/js/tupinicode.js'), [], '1.0', ['strategy' => 'defer', 'in_footer' => true]);
});
```

Cada `<section>` é independente e pode virar um template part ou um bloco "HTML personalizado".

## Pendências

- Link real de inscrição: os botões apontam para `#inscricao` e o CTA final tem `href="#"` (procure `TODO`).
- Logos: são recortes em PNG do PDF. O próprio guia pede a versão vetorial final para produção.
