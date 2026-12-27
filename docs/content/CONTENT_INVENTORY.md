# Content inventory

Snapshot of the published library at the Phase 13 release, taken from the pinned content,
`discovery.json` and the review records. For current review dates run `pnpm content:due`.

| | AI | Development | Content Creation | Total |
| --- | ---: | ---: | ---: | ---: |
| Workflows | 40 | 35 | 25 | 100 |
| New in Phase 13 | 30 | 25 | 15 | 70 |
| Beginner | 11 | 6 | 11 | 28 |
| Intermediate | 18 | 23 | 14 | 55 |
| Advanced | 11 | 6 | 0 | 17 |
| Up to 30 minutes | 2 | 1 | 1 | 4 |
| 31–60 minutes | 26 | 25 | 14 | 65 |
| Over 60 minutes | 12 | 9 | 10 | 31 |
| Freshness risk low | 17 | 13 | 16 | 46 |
| Freshness risk medium | 21 | 21 | 9 | 51 |
| Freshness risk high | 2 | 1 | 0 | 3 |

Dates: every technical and editorial review was finished on 27 December 2026.

## AI

| ID | Title | Topic | Level | Min | Batch | Next review |
| --- | --- | --- | --- | ---: | --- | --- |
| `agent-or-fixed-workflow` | Chọn agent hay quy trình cố định cho một tác vụ | ai-agents | intermediate | 90 | ai-1 | 2027-06-27 |
| `agent-tool-contract` | Thiết kế công cụ để agent gọi đúng | ai-agents | intermediate | 60 | ai-2 | 2027-06-27 |
| `agent-trace-debugging` | Đọc trace của agent để tìm bước sai đầu tiên | ai-agents | advanced | 60 | ai-4 | 2027-06-27 |
| `ai-answer-fact-check` | Kiểm chứng câu trả lời AI trước khi dùng | ai-evaluation | beginner | 30 | ai-1 | 2027-12-27 |
| `ai-call-failure-handling` | Xử lý lời gọi AI bị lỗi, chậm hoặc bị giới hạn | ai-operations | advanced | 75 | ai-4 | 2027-06-27 |
| `ai-context-budget` | Thiết kế ngân sách ngữ cảnh cho AI | context-management | intermediate | 50 | legacy-ai | 2027-06-27 |
| `ai-cost-estimate` | Dự toán chi phí gọi AI cho một tính năng | ai-operations | intermediate | 40 | ai-3 | 2027-06-27 |
| `ai-data-privacy` | Kiểm tra dữ liệu trước khi đưa vào AI | ai-safety | intermediate | 40 | legacy-ai | 2027-06-27 |
| `ai-model-evaluation` | Xây bộ đánh giá hồi quy cho AI | ai-evaluation | advanced | 60 | legacy-ai | 2027-06-27 |
| `ai-model-selection` | Chọn mô hình AI phù hợp cho một tác vụ | model-selection | intermediate | 45 | legacy-ai | 2027-03-27 |
| `ai-model-upgrade-check` | Chuyển sang phiên bản mô hình mới có đường quay lại | model-selection | intermediate | 75 | ai-5 | 2027-06-27 |
| `ai-output-error-analysis` | Phân tích đầu ra AI bị lỗi để chọn việc sửa trước | ai-evaluation | intermediate | 90 | ai-2 | 2027-12-27 |
| `ai-output-monitoring` | Theo dõi chất lượng AI sau phát hành | ai-operations | intermediate | 55 | legacy-ai | 2027-06-27 |
| `ai-pilot-measurement` | Lập kế hoạch đo hiệu quả khi dùng thử AI hai tuần | ai-adoption | intermediate | 60 | ai-5 | 2027-12-27 |
| `ai-prompt-injection-review` | Review ranh giới chỉ dẫn cho ứng dụng AI | ai-safety | advanced | 60 | legacy-ai | 2027-06-27 |
| `ai-usage-policy-one-page` | Soạn quy định dùng AI một trang cho nhóm | ai-adoption | beginner | 60 | ai-1 | 2027-12-27 |
| `ai-vendor-data-terms` | Đọc điều khoản dữ liệu của công cụ AI trước khi dùng | ai-safety | beginner | 45 | ai-3 | 2027-12-27 |
| `automation-design` | Thiết kế tự động hóa tác vụ AI an toàn | ai-automation | intermediate | 60 | legacy-ai | 2027-06-27 |
| `chatbot-human-handoff` | Đặt quy tắc chuyển hội thoại từ chatbot sang nhân viên | ai-support | intermediate | 50 | ai-4 | 2027-12-27 |
| `document-version-compare` | So sánh hai phiên bản tài liệu với AI | ai-knowledge-work | beginner | 40 | ai-4 | 2027-06-27 |
| `llm-batch-processing` | Xử lý hàng nghìn bản ghi bằng AI theo lô | ai-automation | advanced | 90 | ai-6 | 2027-06-27 |
| `llm-judge-calibration` | Hiệu chỉnh AI chấm điểm theo người chấm | ai-evaluation | advanced | 120 | ai-5 | 2027-12-27 |
| `local-model-trial` | Thử một mô hình ngôn ngữ chạy trên máy của bạn | model-selection | intermediate | 90 | ai-6 | 2027-06-27 |
| `long-document-summary` | Tóm tắt tài liệu dài theo phần và soát phần bị bỏ sót | ai-knowledge-work | beginner | 45 | ai-3 | 2027-12-27 |
| `mcp-readonly-server` | Dựng MCP server chỉ đọc cho dữ liệu nội bộ | ai-agents | advanced | 120 | ai-6 | 2027-03-27 |
| `meeting-notes-to-actions` | Biến bản ghi cuộc họp thành quyết định và việc cần làm | ai-knowledge-work | beginner | 30 | ai-1 | 2027-12-27 |
| `pdf-to-clean-text` | Chuyển PDF thành văn bản sạch để AI đọc | ai-data-work | beginner | 45 | ai-3 | 2027-06-27 |
| `pii-redaction-filter` | Dựng bộ lọc che thông tin cá nhân trước khi gửi AI | ai-safety | advanced | 90 | ai-6 | 2027-12-27 |
| `prompt-improvement` | Cải thiện prompt bằng bộ kiểm thử | prompt-engineering | beginner | 45 | legacy-ai | 2027-12-27 |
| `rag-design` | Thiết kế RAG cho tra cứu tài liệu | rag | advanced | 90 | legacy-ai | 2027-06-27 |
| `rag-failure-diagnosis` | Tìm nguyên nhân RAG trả lời sai | rag | advanced | 60 | ai-2 | 2027-12-27 |
| `receipt-extraction-reconcile` | Trích hóa đơn bằng AI và đối soát vào bảng chi phí | structured-output | intermediate | 60 | ai-5 | 2027-12-27 |
| `reusable-ai-context-pack` | Soạn bộ ngữ cảnh dùng lại khi làm việc với AI | context-management | beginner | 45 | ai-5 | 2027-12-27 |
| `safe-ai-output-rendering` | Hiển thị nội dung AI trên web mà không mở lỗ hổng | ai-safety | advanced | 75 | ai-6 | 2027-06-27 |
| `split-overloaded-prompt` | Tách một prompt quá tải thành chuỗi bước | prompt-engineering | intermediate | 120 | ai-3 | 2027-12-27 |
| `spreadsheet-cleaning-with-ai` | Làm sạch bảng dữ liệu với AI mà không mất dữ liệu | ai-data-work | beginner | 45 | ai-1 | 2027-12-27 |
| `sql-report-with-ai` | Viết SQL báo cáo với AI và kiểm chứng con số | ai-data-work | intermediate | 50 | ai-2 | 2027-06-27 |
| `structured-data-extraction` | Trích xuất dữ liệu có cấu trúc với AI | structured-output | intermediate | 50 | legacy-ai | 2027-06-27 |
| `support-reply-drafting` | Soạn nháp trả lời ticket bằng AI từ bài hướng dẫn | ai-support | beginner | 40 | ai-2 | 2027-12-27 |
| `vietnamese-keyword-search` | Dựng tìm kiếm từ khóa tiếng Việt trước khi dùng vector | rag | intermediate | 60 | ai-4 | 2027-06-27 |

## Development

| ID | Title | Topic | Level | Min | Batch | Next review |
| --- | --- | --- | --- | ---: | --- | --- |
| `ai-assisted-development` | Phát triển tính năng với AI Coding Agent | feature-development | intermediate | 45 | legacy-dev | 2027-06-27 |
| `ai-code-review` | Review mã nguồn với AI | code-review | intermediate | 50 | legacy-dev | 2027-12-27 |
| `ai-coding-agent-setup` | Thiết lập AI Coding Agent | agent-setup | beginner | 40 | legacy-dev | 2027-03-27 |
| `api-contract-design` | Thiết kế hợp đồng API có thể kiểm thử | api-design | intermediate | 50 | legacy-dev | 2027-12-27 |
| `api-object-access-test` | Kiểm tra API có để lộ dữ liệu của người khác không | app-security | intermediate | 75 | dev-1 | 2027-06-27 |
| `architecture-decision-record` | Viết ADR cho một quyết định kỹ thuật | feature-development | beginner | 45 | dev-3 | 2027-12-27 |
| `backup-restore-drill` | Diễn tập khôi phục cơ sở dữ liệu từ bản sao lưu | database-operations | advanced | 90 | dev-4 | 2027-06-27 |
| `ci-pipeline-design` | Thiết lập CI kiểm tra thay đổi mã | ci-cd | intermediate | 55 | legacy-dev | 2027-06-27 |
| `container-image-slimming` | Thu gọn image container và bỏ quyền root | ci-cd | intermediate | 60 | dev-4 | 2027-06-27 |
| `cors-error-diagnosis` | Chẩn đoán lỗi CORS khi gọi API từ trình duyệt | debugging | beginner | 35 | dev-2 | 2027-06-27 |
| `database-migration-plan` | Lập kế hoạch migration cơ sở dữ liệu an toàn | database-migration | advanced | 60 | legacy-dev | 2027-06-27 |
| `debug-reproduction` | Tái hiện và khoanh vùng lỗi phần mềm | debugging | intermediate | 45 | legacy-dev | 2027-12-27 |
| `duplicate-request-safety` | Chống tạo trùng khi client gửi lại yêu cầu | api-design | advanced | 90 | dev-3 | 2027-06-27 |
| `flaky-test-fix` | Sửa test lúc đạt lúc hỏng (flaky test) | testing | intermediate | 60 | dev-2 | 2027-06-27 |
| `form-error-a11y` | Sửa thông báo lỗi biểu mẫu để ai cũng hiểu | accessibility | intermediate | 60 | dev-5 | 2027-06-27 |
| `git-recover-commits` | Khôi phục commit bị mất sau reset hoặc rebase | version-control | beginner | 25 | dev-1 | 2027-06-27 |
| `http-cache-headers` | Đặt cache HTTP đúng cho từng loại tài nguyên | performance | intermediate | 60 | dev-5 | 2027-12-27 |
| `incident-first-hour` | Xử lý sự cố production trong giờ đầu | reliability | intermediate | 60 | dev-1 | 2027-12-27 |
| `incident-postmortem` | Viết báo cáo hậu sự cố có hành động theo dõi được | reliability | intermediate | 75 | dev-2 | 2027-12-27 |
| `keyboard-flow-fix` | Kiểm tra và sửa thao tác bàn phím trên giao diện web | accessibility | beginner | 60 | dev-3 | 2027-12-27 |
| `lcp-improvement` | Rút ngắn thời gian hiện nội dung chính của trang (LCP) | performance | intermediate | 75 | dev-3 | 2027-06-27 |
| `leaked-secret-response` | Xử lý khóa bí mật lỡ commit lên Git | app-security | intermediate | 90 | dev-1 | 2027-06-27 |
| `legacy-module-map` | Đọc hiểu một module cũ trước khi sửa | refactoring | intermediate | 60 | dev-4 | 2027-12-27 |
| `major-dependency-upgrade` | Nâng thư viện lên phiên bản major | dependency-management | intermediate | 90 | dev-2 | 2027-06-27 |
| `memory-leak-heap` | Tìm rò rỉ bộ nhớ bằng cách so sánh heap snapshot | performance | advanced | 90 | dev-5 | 2027-06-27 |
| `range-estimate` | Ước lượng một tính năng bằng khoảng thời gian | feature-development | beginner | 45 | dev-5 | 2027-12-27 |
| `regression-test-plan` | Lập bộ kiểm thử hồi quy theo rủi ro | testing | intermediate | 45 | legacy-dev | 2027-12-27 |
| `release-readiness` | Chuẩn bị phát hành và khôi phục phiên bản | release-management | advanced | 55 | legacy-dev | 2027-12-27 |
| `request-tracing-logs` | Bổ sung log để lần theo một request qua hai dịch vụ | reliability | intermediate | 60 | dev-4 | 2027-06-27 |
| `safe-refactoring` | Refactor mã nguồn không đổi hành vi | refactoring | intermediate | 50 | legacy-dev | 2027-12-27 |
| `service-slo-alerts` | Đặt SLO và cảnh báo cho một dịch vụ | reliability | advanced | 90 | dev-5 | 2027-06-27 |
| `slow-sql-query` | Tối ưu một truy vấn SQL chậm bằng kế hoạch thực thi | database-operations | intermediate | 60 | dev-1 | 2027-06-27 |
| `split-large-pull-request` | Tách pull request lớn thành các phần dễ review | code-review | intermediate | 45 | dev-2 | 2027-06-27 |
| `undo-shared-merge` | Hoàn tác một merge đã lên nhánh chung | version-control | intermediate | 40 | dev-3 | 2027-06-27 |
| `vulnerability-alert-triage` | Phân loại cảnh báo lỗ hổng trong dependency | dependency-management | intermediate | 45 | dev-4 | 2027-06-27 |

## Content Creation

| ID | Title | Topic | Level | Min | Batch | Next review |
| --- | --- | --- | --- | ---: | --- | --- |
| `article-performance-review` | Đọc số liệu một bài và chọn một việc cần sửa | content-strategy | intermediate | 45 | content-3 | 2027-06-27 |
| `build-in-public-video` | Sản xuất video Build in Public | build-in-public | intermediate | 100 | legacy-content | 2027-12-27 |
| `conference-talk-proposal` | Viết đề xuất bài nói cho hội thảo kỹ thuật | technical-speaking | intermediate | 75 | content-2 | 2027-12-27 |
| `content-calendar` | Lập lịch nội dung kỹ thuật khả thi | content-strategy | beginner | 35 | legacy-content | 2027-12-27 |
| `content-repurposing` | Tái sử dụng nội dung kỹ thuật đa định dạng | content-distribution | beginner | 45 | legacy-content | 2027-12-27 |
| `edit-for-clarity` | Biên tập bài kỹ thuật dài thành bản dễ đọc | content-editing | intermediate | 90 | content-1 | 2027-12-27 |
| `image-alt-text-pass` | Viết văn bản thay thế (alt text) cho ảnh trong bài | content-accessibility | beginner | 35 | content-1 | 2027-12-27 |
| `live-demo-fallback` | Chuẩn bị demo trực tiếp có phương án dự phòng | technical-speaking | intermediate | 90 | content-2 | 2027-06-27 |
| `product-launch-content` | Chuẩn bị bộ nội dung ra mắt tính năng | content-strategy | intermediate | 75 | legacy-content | 2027-12-27 |
| `readme-first-run` | Viết lại README để người mới chạy được dự án | product-docs | beginner | 60 | content-1 | 2027-06-27 |
| `screencast-tutorial` | Quay screencast hướng dẫn một thao tác kỹ thuật | video-production | intermediate | 90 | content-2 | 2027-06-27 |
| `search-snippet-rewrite` | Viết lại tiêu đề và mô tả tìm kiếm cho một bài | content-distribution | beginner | 60 | content-3 | 2027-06-27 |
| `short-video-edit` | Dựng video kỹ thuật ngắn từ footage | video-production | intermediate | 60 | legacy-content | 2027-12-27 |
| `stale-article-update` | Xử lý một bài kỹ thuật cũ đã lỗi thời | content-strategy | intermediate | 60 | content-2 | 2027-06-27 |
| `support-question-to-doc` | Biến câu hỏi hỗ trợ lặp lại thành trang xử lý | product-docs | intermediate | 50 | content-1 | 2027-06-27 |
| `technical-blog` | Viết bài blog kỹ thuật có ví dụ chạy được | technical-writing | beginner | 90 | legacy-content | 2027-12-27 |
| `technical-case-study` | Viết case study kỹ thuật có bằng chứng | technical-writing | intermediate | 70 | legacy-content | 2027-12-27 |
| `technical-diagram` | Vẽ một sơ đồ kỹ thuật trả lời đúng một câu hỏi | technical-writing | beginner | 45 | content-1 | 2027-06-27 |
| `technical-finding-post` | Viết bài đăng ngắn từ một phát hiện kỹ thuật | content-distribution | beginner | 25 | content-3 | 2027-12-27 |
| `technical-idea-research` | Nghiên cứu ý tưởng nội dung kỹ thuật | idea-research | beginner | 45 | legacy-content | 2027-12-27 |
| `technical-newsletter` | Biên soạn bản tin kỹ thuật | technical-writing | beginner | 45 | legacy-content | 2027-12-27 |
| `technical-tutorial` | Soạn tutorial kỹ thuật có thể làm theo | technical-writing | intermediate | 75 | legacy-content | 2027-12-27 |
| `translate-technical-article` | Dịch bài kỹ thuật sang tiếng Việt đúng giấy phép | content-editing | intermediate | 120 | content-3 | 2027-12-27 |
| `user-release-notes` | Viết ghi chú phát hành cho người dùng | product-docs | beginner | 40 | content-3 | 2027-12-27 |
| `video-caption-file` | Sửa phụ đề tự động thành tệp WebVTT dùng được | content-accessibility | intermediate | 60 | content-2 | 2027-06-27 |

## Collections and learning paths

| ID | Title | Workflows |
| --- | --- | ---: |
| `ai-powered-developer` | Lập trình cùng AI coding agent | 3 |
| `ai-builder-essentials` | Nền tảng xây ứng dụng AI | 3 |
| `tech-creator-toolkit` | Làm nội dung kỹ thuật từ ý tưởng | 3 |
| `ai-quality-toolkit` | Đo và giữ chất lượng AI | 4 |
| `ai-safety-toolkit` | Dùng AI an toàn với dữ liệu | 3 |
| `developer-quality-toolkit` | Gỡ lỗi, thiết kế API và refactor | 4 |
| `release-engineering-toolkit` | CI, migration và phát hành | 3 |
| `technical-content-toolkit` | Viết và dựng nội dung kỹ thuật | 4 |
| `creator-distribution-toolkit` | Lên lịch và phân phối nội dung | 3 |
| `ai-for-daily-work` | Dùng AI cho việc văn phòng hằng ngày | 8 |
| `team-ai-rollout` | Đưa AI vào công việc của nhóm | 6 |
| `agent-building` | Xây agent có công cụ và giới hạn | 6 |
| `document-answers-and-support` | Hỏi đáp tài liệu và hỗ trợ khách hàng | 7 |
| `ai-in-production` | Vận hành tính năng AI ổn định và an toàn | 7 |
| `incident-response-toolkit` | Trực hệ thống và xử lý sự cố | 7 |
| `web-experience-quality` | Trang web nhanh và dễ dùng cho mọi người | 6 |
| `codebase-maintenance` | Bảo trì dự án phần mềm đang chạy | 6 |
| `technical-sharing-formats` | Chia sẻ kiến thức qua bài nói, video và bản dịch | 6 |
| `path-new-developer` | Lộ trình: Developer mới nhận dự án | 7 |
| `path-backend-api` | Lộ trình: Backend developer xây API đáng tin cậy | 7 |
| `path-ai-feature-developer` | Lộ trình: Developer đưa tính năng AI vào sản phẩm | 8 |
| `path-tech-creator` | Lộ trình: Tech creator viết và chăm sóc blog kỹ thuật | 7 |
