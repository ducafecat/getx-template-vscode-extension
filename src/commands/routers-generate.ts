import { Uri, window } from "vscode";
import * as vscode from "vscode";
import { generateRoutersForDirectory } from "./routers-generate-core";

export const routersGenerate = async (uri: Uri) => {
  console.log(uri);

  let targetDirectory = uri.fsPath;
  console.log(targetDirectory);

  try {
    routeNamesGenerate(targetDirectory, uri);

    window.showInformationMessage(
      `Successfully Generated Getx Routers Text File`
    );
  } catch (error) {
    window.showErrorMessage(
      `Error:
        ${error instanceof Error ? error.message : JSON.stringify(error)}`
    );
  }
};

function getRootPath(resource: Uri | undefined): string | undefined {
  let rootPath: string | undefined;
  let workspace = vscode.workspace;
  if (!workspace.workspaceFolders) {
    rootPath = workspace.rootPath;
  } else {
    let root: vscode.WorkspaceFolder | undefined;
    if (workspace.workspaceFolders.length === 1) {
      root = workspace.workspaceFolders[0];
    } else {
      if (resource) {
        root = workspace.getWorkspaceFolder(resource);
      }
    }
    rootPath = root?.uri.fsPath;
  }
  return rootPath;
}

// 生成 route names
function routeNamesGenerate(targetDirectory: string, uri?: Uri) {
  generateRoutersForDirectory(targetDirectory, getRootPath(uri));
}
