import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { adminApi } from '../api/employee'
import type { UpdateRequest } from '../types'
import { STATUS_FILTERS, FIELD_KEY_BY_LABEL } from '../constants'
import { downloadBlob } from '../utils/download'
import styles from '../css/AdminPage.module.css'

export default function AdminPage() {
  const { t } = useTranslation()

  const [requests, setRequests] = useState<UpdateRequest[]>([])
  const [filter, setFilter] = useState<string>('PENDING')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [rejectModal, setRejectModal] = useState<{ id: number; employeeName: string; fieldLabel: string } | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkRejectModal, setBulkRejectModal] = useState(false)
  const [bulkRejectNote, setBulkRejectNote] = useState('')
  const [bulkLoading, setBulkLoading] = useState(false)

  useEffect(() => {
    loadRequests()
    setSelectedIds([])
  }, [filter])

  const loadRequests = async () => {
    setLoading(true)
    try {
      const res = await adminApi.getRequests(filter)
      setRequests(res.data.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const pendingRequests = requests.filter((r) => r.status === 'PENDING')

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id])
  }

  const toggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.length === pendingRequests.length ? [] : pendingRequests.map((r) => r.id)
    )
  }

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return
    if (!confirm(t('admin.bulkApproveConfirm', { count: selectedIds.length }))) return
    setBulkLoading(true)
    try {
      await adminApi.approveBulk(selectedIds)
      toast.success(t('admin.bulkApproveSuccess'))
      setSelectedIds([])
      loadRequests()
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setBulkLoading(false)
    }
  }

  const handleBulkReject = async () => {
    if (selectedIds.length === 0) return
    setBulkLoading(true)
    try {
      await adminApi.rejectBulk(selectedIds, bulkRejectNote)
      toast.success(t('admin.bulkRejectSuccess'))
      setSelectedIds([])
      setBulkRejectModal(false)
      setBulkRejectNote('')
      loadRequests()
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setBulkLoading(false)
    }
  }

  const [exporting, setExporting] = useState(false)

  const handleExport = async (format: 'excel' | 'pdf') => {
    setExporting(true)
    try {
      const res = format === 'excel' ? await adminApi.exportExcel(filter) : await adminApi.exportPdf(filter)
      const ext = format === 'excel' ? 'xlsx' : 'pdf'
      downloadBlob(res.data, `update-requests-${filter.toLowerCase()}.${ext}`)
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setExporting(false)
    }
  }

  const handleApprove = async (id: number) => {
    if (!confirm(t('admin.approve') + '?')) return
    setActionLoading(id)
    try {
      await adminApi.approve(id)
      toast.success(t('admin.approveSuccess'))
      loadRequests()
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setActionLoading(null)
    }
  }

  const openRejectModal = (req: UpdateRequest) => {
    setRejectModal({ id: req.id, employeeName: req.employeeName, fieldLabel: req.fieldLabel })
    setRejectNote('')
  }

  const handleReject = async () => {
    if (!rejectModal) return
    setActionLoading(rejectModal.id)
    try {
      await adminApi.reject(rejectModal.id, rejectNote)
      toast.success(t('admin.rejectSuccess'))
      setRejectModal(null)
      loadRequests()
    } catch (err: any) {
      toast.error(err.response?.data?.message || t('common.error'))
    } finally {
      setActionLoading(null)
    }
  }

  const statusBadge = (status: string) => {
    if (status === 'PENDING') return <span className={styles.badgePending}>{t('admin.statusPending')}</span>
    if (status === 'APPROVED') return <span className={styles.badgeApproved}>{t('admin.statusApproved')}</span>
    return <span className={styles.badgeRejected}>{t('admin.statusRejected')}</span>
  }

  const formatDate = (dt: string) => {
    if (!dt) return '—'
    return new Date(dt).toLocaleString('vi-VN')
  }

  const filterLabel = (f: string) => {
    if (f === 'PENDING') return t('admin.filterPending')
    if (f === 'APPROVED') return t('admin.filterApproved')
    if (f === 'REJECTED') return t('admin.filterRejected')
    return t('admin.filterAll')
  }

  return (
    <div>
      <h1 className={styles.pageTitle}>📋 {t('admin.title')}</h1>

      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              className={`${styles.filterBtn} ${filter === f ? styles.filterBtnActive : ''}`}
              onClick={() => setFilter(f)}
            >
              {filterLabel(f)}
            </button>
          ))}
        </div>
        <div className={styles.toolbarGroup}>
          <button className="btn-secondary" onClick={() => handleExport('excel')} disabled={exporting}>
            📊 {t('admin.exportExcel')}
          </button>
          <button className="btn-secondary" onClick={() => handleExport('pdf')} disabled={exporting}>
            📄 {t('admin.exportPdf')}
          </button>
        </div>
      </div>

      {filter === 'PENDING' && selectedIds.length > 0 && (
        <div className={styles.filterBar} style={{ alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', color: '#374151', marginRight: '0.25rem' }}>
            {t('admin.selectedCount', { count: selectedIds.length })}
          </span>
          <button className={styles.approveBtn} onClick={handleBulkApprove} disabled={bulkLoading}>
            ✅ {t('admin.bulkApprove')}
          </button>
          <button className={styles.rejectBtn} onClick={() => setBulkRejectModal(true)} disabled={bulkLoading}>
            ❌ {t('admin.bulkReject')}
          </button>
        </div>
      )}

      {filter === 'PENDING' && !loading && pendingRequests.length > 0 && (
        <label className={styles.selectAllMobile}>
          <input
            type="checkbox"
            checked={selectedIds.length === pendingRequests.length}
            onChange={toggleSelectAll}
          />
          {t('admin.selectAll')}
        </label>
      )}

      {loading ? (
        <div className={styles.loading}>⏳ {t('common.loading')}</div>
      ) : requests.length === 0 ? (
        <div className={styles.empty}>{t('admin.noRequests')}</div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                {filter === 'PENDING' && (
                  <th>
                    <input
                      type="checkbox"
                      checked={pendingRequests.length > 0 && selectedIds.length === pendingRequests.length}
                      onChange={toggleSelectAll}
                      aria-label={t('admin.selectAll')}
                    />
                  </th>
                )}
                <th>{t('admin.colEmployee')}</th>
                <th>{t('admin.colField')}</th>
                <th>{t('admin.colOldValue')}</th>
                <th>{t('admin.colNewValue')}</th>
                <th>{t('admin.colAttachment')}</th>
                <th>{t('admin.colSubmittedAt')}</th>
                <th>{t('admin.colStatus')}</th>
                {filter === 'PENDING' && <th>{t('admin.colActions')}</th>}
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id}>
                  {filter === 'PENDING' && (
                    <td>
                      {req.status === 'PENDING' && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(req.id)}
                          onChange={() => toggleSelect(req.id)}
                        />
                      )}
                    </td>
                  )}
                  <td data-label={t('admin.colEmployee')}>
                    <div>
                      <div className={styles.empName}>{req.employeeName}</div>
                      <div className={styles.empId}>{req.employeeId}</div>
                    </div>
                  </td>
                  <td className={styles.fieldLabel} data-label={t('admin.colField')}><span>{t(`fields.${FIELD_KEY_BY_LABEL[req.fieldLabel]}`, req.fieldLabel)}</span></td>
                  <td className={styles.oldVal} data-label={t('admin.colOldValue')}><span>{req.oldValue || '—'}</span></td>
                  <td className={styles.newVal} data-label={t('admin.colNewValue')}><span>{req.newValue || '—'}</span></td>
                  <td data-label={t('admin.colAttachment')}>
                    {req.fileUrl && req.fileUrl !== 'Không có tệp đính kèm' ? (
                      <a href={req.fileUrl} target="_blank" rel="noreferrer" className={styles.fileLink}>
                        🔗 {t('admin.viewFile')}
                      </a>
                    ) : (
                      <span className={styles.noFile}>{t('admin.noFile')}</span>
                    )}
                  </td>
                  <td className={styles.dateCell} data-label={t('admin.colSubmittedAt')}><span>{formatDate(req.createdAt)}</span></td>
                  <td data-label={t('admin.colStatus')}>
                    <div>
                      {statusBadge(req.status)}
                      {req.adminNote && (
                        <div className={styles.adminNote}>💬 {req.adminNote}</div>
                      )}
                    </div>
                  </td>
                  {filter === 'PENDING' && (
                    <td data-label={t('admin.colActions')}>
                      {req.status === 'PENDING' && (
                        <div className={styles.actionBtns}>
                          <button
                            className={styles.approveBtn}
                            onClick={() => handleApprove(req.id)}
                            disabled={actionLoading === req.id}
                          >
                            ✅ {t('admin.approve')}
                          </button>
                          <button
                            className={styles.rejectBtn}
                            onClick={() => openRejectModal(req)}
                            disabled={actionLoading === req.id}
                          >
                            ❌ {t('admin.reject')}
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectModal && (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && setRejectModal(null)}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>❌ {t('admin.rejectTitle')}</span>
              <button className={styles.closeBtn} onClick={() => setRejectModal(null)}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.modalInfo}>
                <strong>{rejectModal.employeeName}</strong> — {t(`fields.${FIELD_KEY_BY_LABEL[rejectModal.fieldLabel]}`, rejectModal.fieldLabel)}
              </p>
              <label className={styles.label}>{t('admin.rejectNote')}</label>
              <textarea
                className={styles.textarea}
                rows={4}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder={t('admin.rejectNotePlaceholder')}
              />
              <div className={styles.modalFooter}>
                <button className="btn-secondary" onClick={() => setRejectModal(null)}>
                  {t('common.cancel')}
                </button>
                <button
                  className={styles.rejectConfirmBtn}
                  onClick={handleReject}
                  disabled={actionLoading !== null}
                >
                  {t('admin.rejectConfirm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {bulkRejectModal && (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && setBulkRejectModal(false)}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <span>❌ {t('admin.bulkRejectTitle')}</span>
              <button className={styles.closeBtn} onClick={() => setBulkRejectModal(false)}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.modalInfo}>
                {t('admin.selectedCount', { count: selectedIds.length })}
              </p>
              <label className={styles.label}>{t('admin.rejectNote')}</label>
              <textarea
                className={styles.textarea}
                rows={4}
                value={bulkRejectNote}
                onChange={(e) => setBulkRejectNote(e.target.value)}
                placeholder={t('admin.rejectNotePlaceholder')}
              />
              <div className={styles.modalFooter}>
                <button className="btn-secondary" onClick={() => setBulkRejectModal(false)}>
                  {t('common.cancel')}
                </button>
                <button
                  className={styles.rejectConfirmBtn}
                  onClick={handleBulkReject}
                  disabled={bulkLoading}
                >
                  {t('admin.rejectConfirm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
