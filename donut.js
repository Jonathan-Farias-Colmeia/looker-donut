/* Visualização personalizada para Looker. Uma dimensão, uma medida, sem pivôs. */
looker.plugins.visualizations.add({
  id: 'rosca_canais_personalizada',
  label: 'Rosca personalizada com legenda',
  options: {
    center_label: { type: 'string', label: 'Texto abaixo do total', default: 'vínculos', section: 'Centro' },
    show_center: { type: 'boolean', label: 'Mostrar total no centro', default: true, section: 'Centro' },
    show_values: { type: 'boolean', label: 'Mostrar quantidades na legenda', default: true, section: 'Legenda' },
    show_percent: { type: 'boolean', label: 'Mostrar percentuais na legenda', default: true, section: 'Legenda' },
    decimals: { type: 'number', label: 'Casas decimais do percentual (0 a 2)', default: 2, section: 'Legenda' },
    hole_size: { type: 'number', label: 'Tamanho do centro (%)', default: 68, section: 'Aparência' },
    color_1: { type: 'string', display: 'color', label: 'Cor 1', default: '#3bcfaf', section: 'Cores' },
    color_2: { type: 'string', display: 'color', label: 'Cor 2', default: '#006c68', section: 'Cores' },
    color_3: { type: 'string', display: 'color', label: 'Cor 3', default: '#102b39', section: 'Cores' },
    color_4: { type: 'string', display: 'color', label: 'Cor 4', default: '#e9ad4f', section: 'Cores' },
    color_5: { type: 'string', display: 'color', label: 'Cor 5', default: '#8e80c7', section: 'Cores' }
  },
  create: function(element) { element.innerHTML = ''; },
  updateAsync: function(data, element, config, queryResponse, details, done) {
    var self = this;
    try {
      self.clearErrors();
      element.innerHTML = '';
      config = config || {};
      var fields = queryResponse && queryResponse.fields;
      if (!fields) { self.addError({title: 'Consulta indisponível', message: 'Execute a consulta para visualizar os dados.'}); return; }
      var dimensions = fields.dimension_like || fields.dimensions || [];
      var measures = fields.measure_like || fields.measures || [];
      if (dimensions.length !== 1 || measures.length !== 1) {
        self.addError({title: 'Selecione dois campos', message: 'Use exatamente uma dimensão de canal e uma medida numérica.'}); return;
      }
      if (queryResponse.pivots && queryResponse.pivots.length) {
        self.addError({title: 'Pivô não suportado', message: 'Remova o pivô da consulta.'}); return;
      }
      if (!data || !data.length) { element.textContent = 'Nenhum dado encontrado para os filtros selecionados.'; return; }
      var items = [], total = 0;
      for (var i = 0; i < data.length; i++) {
        var dim = data[i][dimensions[0].name], cell = data[i][measures[0].name];
        var value = cell && cell.value;
        if (value === null || value === undefined) continue;
        if (typeof value !== 'number' || !isFinite(value) || value < 0) {
          self.addError({title: 'Valor inválido', message: 'A medida deve conter números iguais ou maiores que zero.'}); return;
        }
        var name = dim && dim.value !== null && dim.value !== undefined ? String(dim.value) : '(Sem valor)';
        items.push({name: name, value: value}); total += value;
      }
      if (!(total > 0)) { element.textContent = 'Não há valores maiores que zero para exibir.'; return; }
      var palette = ['#3bcfaf','#006c68','#102b39','#e9ad4f','#8e80c7'];
      function safeColor(v, fallback) {
        return typeof v === 'string' && typeof CSS !== 'undefined' && CSS.supports('color', v) ? v : fallback;
      }
      palette = palette.map(function(c, n) { return safeColor(config['color_' + (n + 1)], c); });
      var decimals = Number(config.decimals);
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 2) decimals = 2;
      var percentFormat = new Intl.NumberFormat('pt-BR', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});
      var valueFormat = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
      var hole = Number(config.hole_size);
      if (!isFinite(hole) || hole < 30 || hole > 80) hole = 68;
      var root = document.createElement('div');
      root.className = 'rosca-root';
      var style = document.createElement('style');
      style.textContent = '.rosca-root{box-sizing:border-box;width:100%;height:100%;min-height:0;display:flex;align-items:center;justify-content:center;gap:36px;padding:18px 24px;font-family:Arial,sans-serif;color:#172c3b;overflow:auto}.rosca-root *{box-sizing:border-box}.rosca-chart{position:relative;flex:0 1 250px;width:min(250px,42%);min-width:100px;aspect-ratio:1}.rosca-chart svg{display:block;width:100%;height:100%}.rosca-center{position:absolute;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;pointer-events:none;overflow:hidden}.rosca-center strong{font-size:clamp(19px,3vw,30px);font-weight:700;letter-spacing:-.6px;line-height:1.1;max-width:100%;overflow-wrap:anywhere}.rosca-center span{font-size:11px;letter-spacing:.02em;color:#778795;margin-top:6px}.rosca-legend{flex:0 1 320px;min-width:190px;max-height:100%;overflow:auto}.rosca-row{display:flex;align-items:center;gap:10px;padding:11px 0;font-size:13px;border-bottom:1px solid #edf1f3}.rosca-row:last-child{border-bottom:0}.rosca-dot{flex:none;width:10px;height:10px;border-radius:50%}.rosca-name{flex:1;min-width:0;overflow-wrap:anywhere;color:#344754;font-weight:500}.rosca-number{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:700;color:#253d4b}.rosca-percent{min-width:62px;text-align:right;white-space:nowrap;color:#718391;font-variant-numeric:tabular-nums;font-size:12px}@media(max-width:430px){.rosca-root{flex-direction:column;justify-content:flex-start;gap:14px;padding:12px}.rosca-chart{width:min(200px,70%);flex:none}.rosca-legend{width:100%;max-height:none;flex:none}.rosca-row{padding:8px 0}}@media print{.rosca-root,.rosca-legend{overflow:visible}}';
      element.appendChild(style);
      var chart = document.createElement('div'); chart.className = 'rosca-chart';
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 200 200');
      svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Distribuição por ' + (dimensions[0].label_short || dimensions[0].label || 'categoria'));
      var radius = (100 + hole) / 2;
      var stroke = 100 - hole;
      var circumference = 2 * Math.PI * radius;
      var offset = 0;
      items.forEach(function(item, index) {
        var ratio = item.value / total;
        if (ratio > 0) {
          var circle = document.createElementNS(ns, 'circle');
          circle.setAttribute('cx', '100'); circle.setAttribute('cy', '100'); circle.setAttribute('r', String(radius));
          circle.setAttribute('fill', 'none'); circle.setAttribute('stroke', palette[index % palette.length]); circle.setAttribute('stroke-width', String(stroke));
          circle.setAttribute('stroke-dasharray', (ratio * circumference) + ' ' + circumference);
          circle.setAttribute('stroke-dashoffset', String(-offset * circumference));
          circle.setAttribute('transform', 'rotate(-90 100 100)');
          var title = document.createElementNS(ns, 'title');
          title.textContent = item.name + ': ' + valueFormat.format(item.value) + ' (' + percentFormat.format(ratio * 100) + '%)';
          circle.appendChild(title); svg.appendChild(circle);
        }
        offset += ratio;
      });
      chart.appendChild(svg);
      if (config.show_center !== false) {
        var center = document.createElement('div'); center.className = 'rosca-center';
        center.style.inset = ((100 - hole) / 2 + 2) + '%';
        var strong = document.createElement('strong'); strong.textContent = valueFormat.format(total);
        var label = document.createElement('span'); label.textContent = config.center_label === undefined ? 'vínculos' : String(config.center_label);
        center.appendChild(strong); center.appendChild(label); chart.appendChild(center);
      }
      root.appendChild(chart);
      var legend = document.createElement('div'); legend.className = 'rosca-legend';
      items.forEach(function(item, index) {
        var row = document.createElement('div'); row.className = 'rosca-row';
        var dot = document.createElement('span'); dot.className = 'rosca-dot'; dot.style.backgroundColor = palette[index % palette.length];
        var name = document.createElement('span'); name.className = 'rosca-name'; name.textContent = item.name;
        row.appendChild(dot); row.appendChild(name);
        if (config.show_values !== false) { var number = document.createElement('span'); number.className = 'rosca-number'; number.textContent = valueFormat.format(item.value); row.appendChild(number); }
        if (config.show_percent !== false) { var pct = document.createElement('span'); pct.className = 'rosca-percent'; pct.textContent = percentFormat.format(item.value / total * 100) + '%'; row.appendChild(pct); }
        legend.appendChild(row);
      });
      root.appendChild(legend); element.appendChild(root);
    } catch (error) {
      self.addError({title: 'Erro ao renderizar a rosca', message: String(error.message || error)});
    } finally { done(); }
  }
});
