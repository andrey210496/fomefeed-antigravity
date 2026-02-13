# Firebase Studio (formerly Project IDX / Antigravity) dev environment config
{ pkgs, ... }: {
  channel = "stable-24.05";

  packages = [
    pkgs.nodejs_20
    pkgs.nodePackages.npm
  ];

  idx = {
    extensions = [
      "bradlc.vscode-tailwindcss"
      "esbenp.prettier-vscode"
      "dbaeumer.vscode-eslint"
    ];

    previews = {
      enable = true;
      previews = {
        web = {
          command = ["npm" "run" "dev" "--" "--host" "0.0.0.0" "--port" "$PORT"];
          manager = "web";
        };
      };
    };

    workspace = {
      onCreate = {
        default.openFiles = [
          "src/App.tsx"
          "src/pages/feed/FeedPage.tsx"
          "LEIA-ME.md"
        ];
        npm-install = "npm install";
      };
    };
  };
}
