import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import sinon from 'sinon';
import { TestContext, MockTestOrgData } from '@salesforce/core/testSetup';
import { Connection } from '@salesforce/core';
import { stubSfCommandUx } from '@salesforce/sf-plugins-core';
import DatakitDevopsGenerateManifest from '../../../../../src/commands/datakit/devops/manifest/generate.js';

const MOCK_MANIFEST = {
  dataKitMembers: [
    {
      entityName: 'DataPackageKitDefinition',
      developerName: ['DatakitSample'],
      id: ['1dkFS0000001bS9'],
    },
    {
      entityName: 'CustomField',
      developerName: ['Custom__dlm.DeveloperName__c', 'Custom__dlm.IsActive__c'],
      id: ['00NFS00000E4ubT', '00NFS00000E4vKc'],
    },
    {
      entityName: 'DataSourceObject',
      developerName: ['Account_Home', 'FinancialAccount'],
      id: ['9XDFS00000031u1', '9XDFS00000031u2'],
    },
  ],
};

describe('datakit devops manifest generate', () => {
  const $$ = new TestContext();
  const testOrg = new MockTestOrgData();
  let outputDir: string;

  beforeEach(async () => {
    await $$.stubAuths(testOrg);
    stubSfCommandUx($$.SANDBOX);
    outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'datakit-manifest-test-'));
  });

  afterEach(() => {
    fs.rmSync(outputDir, { recursive: true, force: true });
  });

  it('writes package.xml with correct structure', async () => {
    (Connection.prototype.request as sinon.SinonStub).resolves(MOCK_MANIFEST);

    const result = await DatakitDevopsGenerateManifest.run([
      '--developer-name', 'MyDataKit',
      '--target-org', testOrg.username,
      '--output-dir', outputDir,
    ]);

    expect(result.name).to.equal('package.xml');
    expect(result.path).to.equal(path.join(outputDir, 'package.xml'));

    const xml = fs.readFileSync(result.path, 'utf8');

    expect(xml).to.include('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).to.include('xmlns="http://soap.sforce.com/2006/04/metadata"');

    expect(xml).to.include('<name>DataPackageKitDefinition</name>');
    expect(xml).to.include('<name>CustomField</name>');
    expect(xml).to.include('<name>DataSourceObject</name>');

    expect(xml).to.include('<members>DatakitSample</members>');
    expect(xml).to.include('<members>Custom__dlm.DeveloperName__c</members>');
    expect(xml).to.include('<members>Custom__dlm.IsActive__c</members>');
    expect(xml).to.include('<members>Account_Home</members>');
  });

  it('uses --manifest-name and appends .xml automatically', async () => {
    (Connection.prototype.request as sinon.SinonStub).resolves(MOCK_MANIFEST);

    const result = await DatakitDevopsGenerateManifest.run([
      '--developer-name', 'MyDataKit',
      '--target-org', testOrg.username,
      '--output-dir', outputDir,
      '--manifest-name', 'custom',
    ]);

    expect(result.name).to.equal('custom.xml');
    expect(result.path).to.equal(path.join(outputDir, 'custom.xml'));
    expect(fs.existsSync(result.path)).to.be.true;
  });

  it('calls GET /ssot/datakit/{name}/manifest', async () => {
    (Connection.prototype.request as sinon.SinonStub).resolves(MOCK_MANIFEST);

    await DatakitDevopsGenerateManifest.run([
      '--developer-name', 'MyDataKit',
      '--target-org', testOrg.username,
      '--output-dir', outputDir,
    ]);

    const requestStub = Connection.prototype.request as sinon.SinonStub;
    const call = requestStub.getCalls().find((c) => (c.args[0] as { url: string }).url?.includes('manifest'));
    expect(call).to.exist;
    expect((call!.args[0] as { url: string }).url).to.equal('/ssot/datakit/MyDataKit/manifest');
    expect((call!.args[0] as { method: string }).method).to.equal('GET');
  });
});
