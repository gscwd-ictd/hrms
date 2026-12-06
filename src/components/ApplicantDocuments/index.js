import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Badge, Button, Spinner, Table } from 'reactstrap'
import { getApplicantDocuments, getApplicantDocumentFile } from 'helpers/backend_helper'

const sizeLabel = bytes =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

// the API sends frame / resource protection headers, so the file is fetched (with the session) and shown from a blob URL
const loadFileUrl = async id => URL.createObjectURL(await getApplicantDocumentFile(id))

/** RSP: documents an external applicant uploaded in the Job Portal (for checking) */
const ApplicantDocumentsView = ({ postingApplicantId }) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [preview, setPreview] = useState(null) // { doc, url }
  const [opening, setOpening] = useState(null)

  // free the blob URL when the preview changes / closes
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview])

  const view = async doc => {
    setOpening(doc.type)
    try {
      setPreview({ doc, url: await loadFileUrl(doc.file.id) })
    } catch (e) {
      setError('Could not open the file.')
    } finally {
      setOpening(null)
    }
  }

  const openInNewTab = async doc => {
    setOpening(doc.type)
    try {
      const url = await loadFileUrl(doc.file.id)
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e) {
      setError('Could not open the file.')
    } finally {
      setOpening(null)
    }
  }

  useEffect(() => {
    if (!postingApplicantId) return
    setData(null)
    setError(null)
    getApplicantDocuments(postingApplicantId)
      .then(setData)
      .catch(e =>
        setError(e?.response?.data?.message || 'Could not load the documents.')
      )
  }, [postingApplicantId])

  if (error) return <Alert color="danger">{error}</Alert>
  if (!data)
    return (
      <div className="text-center p-4">
        <Spinner size="sm" /> Loading documents...
      </div>
    )
  if (data.internal)
    return (
      <Alert color="info" className="mb-0">
        Internal applicant: no documents are uploaded through the Job Portal.
      </Alert>
    )

  return (
    <div>
      {data.missingRequired?.length ? (
        <Alert color="warning">
          Missing required: {data.missingRequired.join('; ')}
        </Alert>
      ) : null}
      {data.generalManager ? (
        <p className="text-muted mb-2">
          Application letter should be addressed to{' '}
          <strong>{data.generalManager.name}</strong>,{' '}
          {data.generalManager.position}.
        </p>
      ) : null}

      <Table bordered responsive className="align-middle">
        <thead className="table-light">
          <tr>
            <th style={{ width: '45%' }}>Document</th>
            <th>File</th>
            <th>Uploaded</th>
            <th className="text-center" style={{ width: '18%' }}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {data.documents.map(doc => (
            <tr key={doc.type}>
              <td>
                {doc.label}{' '}
                {doc.required ? (
                  <Badge color="danger" className="ms-1">
                    Required
                  </Badge>
                ) : null}
              </td>
              <td>
                {doc.file ? (
                  <>
                    {doc.file.originalName}
                    <div className="text-muted small">
                      {sizeLabel(doc.file.fileSize)}
                    </div>
                  </>
                ) : (
                  <span className="text-muted">Not uploaded</span>
                )}
              </td>
              <td>{doc.file ? doc.file.uploadedAt : '-'}</td>
              <td className="text-center">
                {doc.file ? (
                  <>
                    <Button
                      color="info"
                      size="sm"
                      className="me-1"
                      disabled={opening !== null}
                      onClick={() => view(doc)}
                    >
                      {opening === doc.type ? (
                        <Spinner size="sm" />
                      ) : (
                        <i className="fas fa-eye"></i>
                      )}{' '}
                      View
                    </Button>
                    <Button
                      outline
                      color="secondary"
                      size="sm"
                      disabled={opening !== null}
                      title="Open in a new tab"
                      onClick={() => openInNewTab(doc)}
                    >
                      <i className="fas fa-external-link-alt"></i>
                    </Button>
                  </>
                ) : (
                  '-'
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {preview ? (
        <div className="border rounded">
          <div className="d-flex justify-content-between align-items-center p-2 bg-light">
            <strong>{preview.doc.label}</strong>
            <Button size="sm" color="secondary" onClick={() => setPreview(null)}>
              Close
            </Button>
          </div>
          {preview.doc.file.mimeType === 'application/pdf' ? (
            <iframe
              title={preview.doc.label}
              src={preview.url}
              style={{ width: '100%', height: 800, border: 0 }}
            />
          ) : (
            <div className="text-center p-2">
              <img
                alt={preview.doc.label}
                src={preview.url}
                style={{ maxWidth: '100%' }}
              />
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

ApplicantDocumentsView.propTypes = {
  postingApplicantId: PropTypes.string,
}

export default ApplicantDocumentsView
