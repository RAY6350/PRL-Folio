// Exécuté avant chaque fichier de test (angular.json : test.options.setupFiles).
// Les tests de composants avec axe (accessibilité) peuvent dépasser les 5 s par défaut quand la machine est chargée
// ou que toute la suite tourne en parallèle : 20 s, sans changer ce que chaque test vérifie.
vi.setConfig({ testTimeout: 20_000, hookTimeout: 20_000 });
