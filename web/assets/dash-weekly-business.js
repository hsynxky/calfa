(window.CALFA_DASH_EXT = window.CALFA_DASH_EXT || []).push((D) => {
  const W = window.CALFA_WEEK;
  if (!W) return;
  const { V, DS, dsave, reV, esc, view } = D;
  const latest = W.step(W.monday(Date.now()), -1);
  const weeks = Array.from({ length: 12 }, (_, i) => W.step(latest, -i));
  const sample = W.sample(latest);
  const report = DS.weeklyBusiness ||= { week: latest, store: '', archive: Object.fromEntries(weeks.slice(1).map((day) => [day, true])) };
  report.archive ||= {};
  if (!weeks.includes(report.week) && !report.archive[report.week]) report.week = latest;
  const archivedWeeks = [...new Set([...weeks, ...Object.keys(report.archive)])].sort().reverse();
  const list = (pairs, selected) => pairs.map(([id, name]) =>
    '<option value="' + esc(id) + '"' + (id === selected ? ' selected' : '') + '>' + esc(name) + '</option>').join('');
  const kit = {
    section: (label, content) => '<div class="box"><div class="box-h"><h2>' + esc(label) + '</h2></div>' + content + '</div>',
    table: (head, rows) => rows.length ?
      '<div class="table-wrap" style="overflow:auto"><table><thead><tr>' +
      head.map((c) => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>' : '<p class="muted">Bu bölümde kayıt yok.</p>',
    kpis: (cards) => D.cards(cards.map(([a, b, c]) => [esc(a), esc(b), esc(c)])),
  };
  const expenses = window.CalfaExpenses;
  report.snapshots ||= {};
  function withExpenses(day){
    return W.sample(day).map(s => {
      const frozen = report.snapshots[day + '/' + s.id];
      const rows = expenses.examples(DS).filter(r=>r.store === s.id && expenses.monday(r.day) === day);
      return {...s, expenses:frozen || expenses.totals(rows)};
    });
  }
  const overview = V.genel;
  const quick = V.rapor;
  V.rapor = () => quick() + '<div class="acts"><a class="btn sm" href="#rapor-arsivi">Detaylı rapor ve arşiv</a></div>';
  const scope = () => sample.filter((r) => !report.store || r.id === report.store).map((r) => r.id);
  const saved = () => report.archive[report.week] === true ? sample.map((r) => r.id) : report.archive[report.week] || [];
  const allSaved = () => scope().every((id) => saved().includes(id));
  V.genel = () => overview() + '<div class="box"><div class="box-h"><h2>Haftalık İşletme Raporu</h2><a class="btn sm" href="#rapor-arsivi">Rapor arşivini aç</a></div><p>Mağaza, kargo, hakediş ve ürün kârını hafta hafta incele.</p></div>';
  V['rapor-arsivi'] = () => {
    const storeFilter = (r) => !report.store || r.id === report.store;
    return '<div class="vh"><div><h1>Haftalık İşletme Raporu</h1><p>Örnek mağaza verileri · ' + esc(W.weekLabel(report.week)) + '</p></div></div>' +
      '<div class="box"><div class="filters"><label class="lbl-in">Rapor haftası<select id="dwr-week">' +
      list(archivedWeeks.map((day) => [day, W.weekLabel(day)]), report.week) +
      '</select></label><label class="lbl-in">Mağaza<select id="dwr-store">' +
      list([['', 'Tüm mağazalar'], ...sample.map((r) => [r.id, r.name])], report.store) +
      '</select></label><button class="btn sm" type="button" id="dwr-save"' + (allSaved() ? ' disabled' : '') +
      '>Bu haftayı arşivle</button><button class="btn sm" type="button" id="dwr-print">Yazdır / PDF</button></div>' +
      '<p class="muted">' + (allSaved() ? 'Arşiv · örnek rapor' : 'Taslak · bu haftayı demo arşivine kaydedebilirsin') + '</p></div>' +
      W.sections(withExpenses(report.week).filter(storeFilter), W.sample(W.step(report.week, -1)).filter(storeFilter), kit);
  };
  view.addEventListener('change', (e) => {
    if (e.target.id === 'dwr-week') report.week = e.target.value;
    else if (e.target.id === 'dwr-store') report.store = e.target.value;
    else return;
    dsave();
    reV();
  });
  view.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button?.id === 'dwr-print') window.print();
    if (button?.id !== 'dwr-save') return;
    for(const s of withExpenses(report.week)) {
      if(scope().includes(s.id)) report.snapshots[report.week + '/' + s.id] ||= s.expenses;
    }
    report.archive[report.week] = [...new Set([...saved(), ...scope()])];
    dsave();
    D.toast('Örnek hafta arşive kaydedildi.');
    reV();
  });
});
