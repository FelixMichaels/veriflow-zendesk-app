# Setup Instructions

## Initial GitHub Setup

1. **Create the repository on GitHub:**
   - Go to https://github.com/new
   - Repository name: `veriflow-zendesk-app`
   - Description: "Zendesk integration app for VeriFlow identity verification"
   - Choose Public or Private
   - **Do NOT** initialize with README, .gitignore, or license (we already have these)

2. **Connect local repo to GitHub:**
   ```bash
   cd /Users/michael/Documents/veriflow-zendesk-app
   git remote add origin https://github.com/FelixMichaels/veriflow-zendesk-app.git
   git branch -M main
   git push -u origin main
   ```

3. **Verify the push:**
   - Visit https://github.com/FelixMichaels/veriflow-zendesk-app
   - All files should be visible

## Development Workflow

### Making Changes

1. Make your changes to the app files
2. Test locally (if using ZCLI)
3. Commit changes:
   ```bash
   git add .
   git commit -m "Description of changes"
   git push
   ```

### Versioning

1. Update version in `manifest.json`
2. Update version in `package.json`
3. Add entry to `CHANGELOG.md`
4. Commit and tag:
   ```bash
   git add .
   git commit -m "Bump version to X.Y.Z"
   git tag -a vX.Y.Z -m "Version X.Y.Z"
   git push origin main --tags
   ```

### Packaging

Run the deploy script to create a new zip file:
```bash
./deploy.sh
```

This creates `veriflow-zendesk-app-vX.Y.Z.zip` ready for distribution.

## Next Steps

- [ ] Create GitHub repository
- [ ] Push initial commit
- [ ] Set up GitHub Actions (optional)
- [ ] Add repository to GitHub organization (if applicable)
- [ ] Update main VeriFlow repo to reference this integration
