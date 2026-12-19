import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createResource, getResource, updateResource } from '../services/api.js';

const RESOURCE_TYPES = ['VM', 'Database', 'Storage', 'Container', 'LoadBalancer'];
const ENVIRONMENTS = ['dev', 'staging', 'production'];
const PROVIDERS = ['AWS', 'Azure', 'GCP', 'Other'];
const BACKEND_FIELD_PREFIXES = [
  ['name', /^Name\b/i],
  ['type', /^Type\b/i],
  ['environment', /^Environment\b/i],
  ['provider', /^Provider\b/i],
  ['region', /^Region\b/i],
  ['monthlyCost', /^(?:Monthly cost|Invalid monthlyCost)\b/i],
  ['owner', /^Owner\b/i],
  ['tags', /^Tags?\b/i],
];

const EMPTY_FORM = {
  name: '',
  type: '',
  environment: '',
  provider: '',
  region: '',
  monthlyCost: '',
  owner: '',
  tags: '',
};

const parseTags = (value) => value.split(',').map((tag) => tag.trim()).filter(Boolean);

function validateForm(form) {
  const errors = {};
  const name = form.name.trim();

  if (!name) errors.name = 'Name is required';
  else if (name.length > 100) errors.name = 'Name cannot exceed 100 characters';

  if (!RESOURCE_TYPES.includes(form.type)) errors.type = 'Select a valid resource type';
  if (!ENVIRONMENTS.includes(form.environment)) errors.environment = 'Select an environment';
  if (!PROVIDERS.includes(form.provider)) errors.provider = 'Select a provider';

  if (form.region.trim().length > 50) {
    errors.region = 'Region cannot exceed 50 characters';
  }

  if (form.monthlyCost.trim() === '') {
    errors.monthlyCost = 'Monthly cost is required';
  } else if (!Number.isFinite(Number(form.monthlyCost))) {
    errors.monthlyCost = 'Monthly cost must be a number';
  } else if (Number(form.monthlyCost) < 0) {
    errors.monthlyCost = 'Monthly cost must be greater than or equal to 0';
  }

  if (form.owner.trim().length > 100) {
    errors.owner = 'Owner cannot exceed 100 characters';
  }

  const tags = parseTags(form.tags);
  if (tags.length > 50) {
    errors.tags = 'Tags cannot exceed 50 entries';
  } else if (tags.some((tag) => tag.length > 50)) {
    errors.tags = 'Tag cannot exceed 50 characters';
  }

  return errors;
}

function mapBackendErrors(requestError) {
  const fieldErrors = {};

  if (requestError.status === 409) {
    fieldErrors.name = requestError.message;
  }

  (Array.isArray(requestError.errors) ? requestError.errors : []).forEach((item) => {
    if (item && typeof item === 'object' && item.field && item.message) {
      const field = item.field.startsWith('tags.') ? 'tags' : item.field;
      fieldErrors[field] = item.message;
    } else if (typeof item === 'string') {
      const match = BACKEND_FIELD_PREFIXES.find(([, prefix]) => prefix.test(item));
      if (match) fieldErrors[match[0]] = item;
    }
  });

  return fieldErrors;
}

function FieldError({ id, children }) {
  if (!children) return null;
  return <p className="form-field-error" id={id} role="alert">{children}</p>;
}

function ResourceForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loadingResource, setLoadingResource] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      setForm(EMPTY_FORM);
      setErrors({});
      setLoadError('');
      setLoadingResource(false);
      return undefined;
    }

    let active = true;
    setLoadingResource(true);
    setLoadError('');

    getResource(id)
      .then(({ data }) => {
        if (!active) return;
        const resource = data.data;
        setForm({
          name: resource.name || '',
          type: resource.type || '',
          environment: resource.environment || '',
          provider: resource.provider || '',
          region: resource.region || '',
          monthlyCost: String(resource.monthlyCost ?? ''),
          owner: resource.owner || '',
          tags: (resource.tags || []).join(', '),
        });
      })
      .catch((requestError) => {
        if (active) setLoadError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingResource(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setSaveError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateForm(form);
    setErrors(validationErrors);
    setSaveError('');

    if (Object.keys(validationErrors).length > 0) return;

    const payload = {
      name: form.name.trim(),
      type: form.type,
      environment: form.environment,
      provider: form.provider,
      region: form.region.trim(),
      monthlyCost: Number(form.monthlyCost),
      owner: form.owner.trim(),
      tags: parseTags(form.tags),
    };

    setSaving(true);
    try {
      if (isEditing) {
        await updateResource(id, payload);
      } else {
        await createResource(payload);
      }

      navigate('/resources', {
        state: { successMessage: isEditing ? 'Resource updated successfully.' : 'Resource created successfully.' },
      });
    } catch (requestError) {
      const backendFieldErrors = mapBackendErrors(requestError);
      setErrors(backendFieldErrors);
      if (Object.keys(backendFieldErrors).length === 0) {
        setSaveError(requestError.message);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loadingResource) {
    return <section className="page resource-form-state" role="status">Loading resource…</section>;
  }

  if (loadError) {
    return (
      <section className="page">
        <Link className="back-link" to="/resources">← Back to resources</Link>
        <div className="form-message form-message-error" role="alert">
          Could not load this resource: {loadError}
        </div>
      </section>
    );
  }

  return (
    <section className="page resource-form-page">
      <Link className="back-link" to={isEditing ? `/resources/${id}` : '/resources'}>
        ← {isEditing ? 'Back to resource' : 'Back to resources'}
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{isEditing ? 'RESOURCE SETTINGS' : 'INVENTORY'}</p>
          <h1>{isEditing ? 'Edit resource' : 'Add a resource'}</h1>
          <p className="page-description">
            {isEditing ? 'Update the resource details in your inventory.' : 'Add a cloud resource to your inventory.'}
          </p>
        </div>
      </div>

      {saveError && <div className="form-message form-message-error" role="alert">{saveError}</div>}

      <form className="resource-form-card" onSubmit={handleSubmit} noValidate>
        <div className="resource-form-grid">
          <label className="form-field">
            <span>Resource name <span className="required-mark">*</span></span>
            <input
              autoComplete="off"
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'resource-name-error' : undefined}
            />
            <FieldError id="resource-name-error">{errors.name}</FieldError>
          </label>

          <label className="form-field">
            <span>Resource type <span className="required-mark">*</span></span>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              aria-invalid={Boolean(errors.type)}
              aria-describedby={errors.type ? 'resource-type-error' : undefined}
            >
              <option value="">Select type</option>
              {RESOURCE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            <FieldError id="resource-type-error">{errors.type}</FieldError>
          </label>

          <label className="form-field">
            <span>Environment <span className="required-mark">*</span></span>
            <select
              name="environment"
              value={form.environment}
              onChange={handleChange}
              aria-invalid={Boolean(errors.environment)}
              aria-describedby={errors.environment ? 'resource-environment-error' : undefined}
            >
              <option value="">Select environment</option>
              {ENVIRONMENTS.map((environment) => (
                <option key={environment} value={environment}>{environment}</option>
              ))}
            </select>
            <FieldError id="resource-environment-error">{errors.environment}</FieldError>
          </label>

          <label className="form-field">
            <span>Provider <span className="required-mark">*</span></span>
            <select
              name="provider"
              value={form.provider}
              onChange={handleChange}
              aria-invalid={Boolean(errors.provider)}
              aria-describedby={errors.provider ? 'resource-provider-error' : undefined}
            >
              <option value="">Select provider</option>
              {PROVIDERS.map((provider) => <option key={provider} value={provider}>{provider}</option>)}
            </select>
            <FieldError id="resource-provider-error">{errors.provider}</FieldError>
          </label>

          <label className="form-field">
            <span>Region</span>
            <input
              name="region"
              value={form.region}
              onChange={handleChange}
              maxLength={50}
              aria-invalid={Boolean(errors.region)}
              aria-describedby={errors.region ? 'resource-region-error' : undefined}
            />
            <FieldError id="resource-region-error">{errors.region}</FieldError>
          </label>

          <label className="form-field">
            <span>Monthly cost <span className="required-mark">*</span></span>
            <input
              name="monthlyCost"
              type="number"
              min="0"
              step="any"
              value={form.monthlyCost}
              onChange={handleChange}
              aria-invalid={Boolean(errors.monthlyCost)}
              aria-describedby={errors.monthlyCost ? 'resource-cost-error' : undefined}
            />
            <FieldError id="resource-cost-error">{errors.monthlyCost}</FieldError>
          </label>

          <label className="form-field">
            <span>Owner</span>
            <input
              name="owner"
              value={form.owner}
              onChange={handleChange}
              maxLength={100}
              aria-invalid={Boolean(errors.owner)}
              aria-describedby={errors.owner ? 'resource-owner-error' : undefined}
            />
            <FieldError id="resource-owner-error">{errors.owner}</FieldError>
          </label>

          <label className="form-field form-field-wide">
            <span>Tags</span>
            <input
              name="tags"
              value={form.tags}
              onChange={handleChange}
              placeholder="production, customer-facing, critical"
              aria-invalid={Boolean(errors.tags)}
              aria-describedby={errors.tags ? 'resource-tags-error' : 'resource-tags-help'}
            />
            <span className="form-field-help" id="resource-tags-help">Separate tags with commas.</span>
            <FieldError id="resource-tags-error">{errors.tags}</FieldError>
          </label>
        </div>

        <div className="resource-form-footer">
          <span className="form-required-note"><span className="required-mark">*</span> Required fields</span>
          <div className="form-actions">
            <Link
              className="button button-secondary"
              to={isEditing ? `/resources/${id}` : '/resources'}
              aria-disabled={saving}
            >
              Cancel
            </Link>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create resource'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

export default ResourceForm;
