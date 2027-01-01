import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  extractPageRelativePath,
  findPackageRoot,
  generateRoutersForDirectory,
} from "../../commands/routers-generate-core";

suite("Routers Generate Test Suite", () => {
  test("extracts page relative path inside Melos monorepo package", () => {
    assert.strictEqual(
      extractPageRelativePath(
        "/repo/packages/app_a/lib/pages/user/profile/index.dart"
      ),
      "user/profile"
    );
    assert.strictEqual(
      extractPageRelativePath(
        "C:\\repo\\packages\\app_a\\lib\\pages\\home\\index.dart"
      ),
      "home"
    );
    assert.strictEqual(
      extractPageRelativePath("/repo/packages/app_a/lib/pages/index.dart"),
      undefined
    );
  });

  test("generates router files in each Melos sub-package root", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "getx-melos-test-"));
    try {
      const pkgA = path.join(tmp, "packages", "app_a");
      const pkgB = path.join(tmp, "packages", "app_b");

      fs.mkdirSync(path.join(pkgA, "lib", "pages", "home"), {
        recursive: true,
      });
      fs.mkdirSync(path.join(pkgA, "lib", "pages", "user", "profile"), {
        recursive: true,
      });
      fs.writeFileSync(path.join(pkgA, "pubspec.yaml"), "name: app_a\n");
      fs.writeFileSync(path.join(pkgA, "lib", "pages", "index.dart"), "");
      fs.writeFileSync(
        path.join(pkgA, "lib", "pages", "home", "index.dart"),
        ""
      );
      fs.writeFileSync(
        path.join(pkgA, "lib", "pages", "user", "profile", "index.dart"),
        ""
      );

      fs.mkdirSync(path.join(pkgB, "lib", "pages", "settings"), {
        recursive: true,
      });
      fs.writeFileSync(path.join(pkgB, "pubspec.yaml"), "name: app_b\n");
      fs.writeFileSync(
        path.join(pkgB, "lib", "pages", "settings", "index.dart"),
        ""
      );

      assert.strictEqual(
        findPackageRoot(path.join(pkgA, "lib", "pages", "home", "index.dart")),
        pkgA
      );

      generateRoutersForDirectory(path.join(tmp, "packages"), tmp);

      const namesA = fs.readFileSync(
        path.join(pkgA, "lib", "common", "routers", "names.txt"),
        "utf8"
      );
      assert.ok(namesA.includes("static const home = '/home';"));
      assert.ok(namesA.includes("static const userProfile = '/user_profile';"));
      assert.ok(!namesA.includes("packages"));

      const pagesA = fs.readFileSync(
        path.join(pkgA, "lib", "common", "routers", "pages.txt"),
        "utf8"
      );
      assert.ok(pagesA.includes("page: () => const HomePage(),"));
      assert.ok(pagesA.includes("page: () => const ProfilePage(),"));

      const indexA = fs.readFileSync(
        path.join(pkgA, "lib", "pages", "index.txt"),
        "utf8"
      );
      assert.ok(indexA.includes("export 'home/index.dart';"));
      assert.ok(indexA.includes("export 'user/profile/index.dart';"));

      const namesB = fs.readFileSync(
        path.join(pkgB, "lib", "common", "routers", "names.txt"),
        "utf8"
      );
      assert.ok(namesB.includes("static const settings = '/settings';"));

      assert.strictEqual(
        fs.existsSync(path.join(tmp, "lib", "common", "routers", "names.txt")),
        false
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("preserves standard single-package Flutter layout and resets existing output", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "getx-single-test-"));
    try {
      fs.mkdirSync(path.join(tmp, "lib", "pages", "login"), {
        recursive: true,
      });
      fs.writeFileSync(path.join(tmp, "pubspec.yaml"), "name: single_app\n");
      fs.writeFileSync(
        path.join(tmp, "lib", "pages", "login", "index.dart"),
        ""
      );

      generateRoutersForDirectory(path.join(tmp, "lib", "pages"), tmp);
      generateRoutersForDirectory(path.join(tmp, "lib", "pages"), tmp);

      const names = fs.readFileSync(
        path.join(tmp, "lib", "common", "routers", "names.txt"),
        "utf8"
      );
      assert.strictEqual(
        names.trim().split(/\r?\n/).length,
        1
      );
      assert.ok(names.includes("static const login = '/login';"));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
