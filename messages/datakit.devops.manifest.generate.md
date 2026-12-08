# summary

Generate a package.xml manifest from a DevOps Data Kit definition.

# description

Calls the Data 360 Connect API to retrieve the manifest for a Data Kit, then writes it as a well-formatted package.xml file.

# flags.developer-name.summary

Developer name of the Data Kit to generate the manifest for.

# flags.target-org.summary

Username or alias of the target org.

# flags.output-dir.summary

Directory to write the manifest file to. Defaults to the current directory.

# flags.manifest-name.summary

Name of the generated manifest file. Defaults to package.xml.

# examples

- Generate a manifest for a Data Kit to the current directory:

  <%= config.bin %> <%= command.id %> --developer-name MyDataKit

- Generate a manifest and write it to a specific directory:

  <%= config.bin %> <%= command.id %> --developer-name MyDataKit --output-dir manifest/

- Generate a manifest with a custom file name:

  <%= config.bin %> <%= command.id %> --developer-name MyDataKit --manifest-name myDataKit.xml

- Generate a manifest from a specific org:

  <%= config.bin %> <%= command.id %> --developer-name MyDataKit --target-org myOrg

# success

Manifest "%s" written to %s.

# error.manifestRequestFailed

Failed to retrieve manifest from the Connect API: %s

# error.noTargetOrg

No target org specified and no default org found. Use --target-org or set a default org with "sf org login".
