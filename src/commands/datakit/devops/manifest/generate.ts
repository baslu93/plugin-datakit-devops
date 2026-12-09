import { join } from 'node:path';
import * as fs from 'node:fs';
import { XMLBuilder } from 'fast-xml-parser';
import { SfCommand, Flags } from '@salesforce/sf-plugins-core';
import { Messages, Org } from '@salesforce/core';

const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>\n';
const XML_NS_URL = 'http://soap.sforce.com/2006/04/metadata';

Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);
const messages = Messages.loadMessages('plugin-datakit-devops', 'datakit.devops.manifest.generate');

interface DataKitMember {
  entityName: string;
  developerName: string[];
  id: string[];
}

interface ManifestResponse {
  dataKitMembers: DataKitMember[];
}

export type DatakitDevopsManifestGenerateResult = {
  name: string;
  path: string;
};

export default class DatakitDevopsManifestGenerate extends SfCommand<DatakitDevopsManifestGenerateResult> {
  public static readonly summary = messages.getMessage('summary');
  public static readonly description = messages.getMessage('description');
  public static readonly examples = messages.getMessages('examples');

  public static readonly flags = {
    'developer-name': Flags.string({
      summary: messages.getMessage('flags.developer-name.summary'),
      char: 'n',
      required: true,
    }),
    'target-org': Flags.optionalOrg({
      summary: messages.getMessage('flags.target-org.summary'),
    }),
    'api-version': Flags.orgApiVersion(),
    'output-dir': Flags.string({
      summary: messages.getMessage('flags.output-dir.summary'),
      char: 'd',
    }),
    'manifest-name': Flags.string({
      summary: messages.getMessage('flags.manifest-name.summary'),
      char: 'x',
      default: 'package.xml',
    }),
  };

  public async run(): Promise<DatakitDevopsManifestGenerateResult> {
    const { flags } = await this.parse(DatakitDevopsManifestGenerate);

    const org = flags['target-org'] as Org | undefined;
    if (!org) throw messages.createError('error.noTargetOrg');

    const developerName = flags['developer-name'] as string;
    const connection = org.getConnection(flags['api-version'] as string | undefined);

    let manifest: ManifestResponse;
    try {
      manifest = await connection.request<ManifestResponse>({
        method: 'GET',
        url: `/ssot/datakit/${developerName}/manifest`,
      });
    } catch (err) {
      throw messages.createError('error.manifestRequestFailed', [(err as Error).message]);
    }

    const manifestName = ensureXmlExtension(flags['manifest-name'] ?? 'package.xml');
    const outputDir = flags['output-dir'];

    if (outputDir) {
      await fs.promises.mkdir(outputDir, { recursive: true });
    }

    const outputPath = outputDir ? join(outputDir, manifestName) : manifestName;
    await fs.promises.writeFile(outputPath, buildPackageXml(manifest, connection.version), 'utf8');

    this.log(messages.getMessage('success', [manifestName, outputPath]));

    return { name: manifestName, path: outputPath };
  }
}

function ensureXmlExtension(fileName: string): string {
  return fileName.endsWith('.xml') ? fileName : `${fileName}.xml`;
}

function buildPackageXml(manifest: ManifestResponse, apiVersion: string): string {
  const builder = new XMLBuilder({
    format: true,
    indentBy: '    ',
    ignoreAttributes: false,
  });

  const obj = {
    Package: {
      '@_xmlns': XML_NS_URL,
      types: (manifest.dataKitMembers ?? []).map((entry) => ({
        members: entry.developerName,
        name: entry.entityName,
      })),
      version: apiVersion,
    },
  };

  return XML_DECL.concat(builder.build(obj));
}
