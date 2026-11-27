(function () {
  var s = window.lampa_settings || (window.lampa_settings = {});
  s.disable_features = s.disable_features || {};

  s.disable_features.lgbt = true;
  s.disable_features.dmca = true;

  if (window.Lampa && Lampa.Storage) {
    Lampa.Storage.set('lgbt_content_block', true);
    Lampa.Storage.set('dmca_block', true);
  }
})();