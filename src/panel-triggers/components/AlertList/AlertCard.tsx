import React, { PureComponent, CSSProperties } from 'react';
import { cx } from '@emotion/css';
import _ from 'lodash';
// eslint-disable-next-line
import moment from 'moment';
import { isNewProblem, formatLastChange, getAckModalActionProps, isTestAlert } from '../../utils';
import { ProblemsPanelOptions, TriggerSeverity } from '../../types';
import { AckProblemData, AckModal } from '../AckModal';
import { EventTag } from '../EventTag';
import AlertAcknowledges from './AlertAcknowledges';
import AlertIcon from './AlertIcon';
import { ProblemDTO, ZBXTag } from '../../../datasource/types';
import { ModalController } from '../../../components';
import { DataSourceRef } from '@grafana/schema';
import { Tooltip } from '@grafana/ui';
import { DataSourceNames, getDataSourceName, getDataSourceNames } from '../../datasourceNames';
import { getPanelLanguage, getPanelTexts, PanelTexts } from '../../localization';
import { AlertModal } from './AlertModal';
import MaintenanceIcon from './MaintenanceIcon';

const IIRIS_TIME_FORMAT = 'DD.MM.YYYY HH:mm:ss';

interface AlertCardProps {
  problem: ProblemDTO;
  panelOptions: ProblemsPanelOptions;
  onTagClick?: (tag: ZBXTag, datasource: DataSourceRef | string, ctrlKey?: boolean, shiftKey?: boolean) => void;
  onProblemAck?: (problem: ProblemDTO, data: AckProblemData) => Promise<any> | any;
  texts?: PanelTexts;
}

interface AlertCardState {
  datasourceNames: DataSourceNames;
}

export default class AlertCard extends PureComponent<AlertCardProps, AlertCardState> {
  state: AlertCardState = { datasourceNames: {} };
  private unmounted = false;

  componentDidMount() {
    this.loadDatasourceName();
  }

  componentDidUpdate(prevProps: AlertCardProps) {
    if (!_.isEqual(prevProps.problem.datasource, this.props.problem.datasource)) {
      this.loadDatasourceName();
    }
  }

  componentWillUnmount() {
    this.unmounted = true;
  }

  async loadDatasourceName() {
    const names = await getDataSourceNames([this.props.problem.datasource]);
    if (!this.unmounted) {
      this.setState(({ datasourceNames }) => ({ datasourceNames: { ...datasourceNames, ...names } }));
    }
  }

  handleTagClick = (tag: ZBXTag, datasource: DataSourceRef | string, ctrlKey?: boolean, shiftKey?: boolean) => {
    if (this.props.onTagClick) {
      this.props.onTagClick(tag, datasource, ctrlKey, shiftKey);
    }
  };

  ackProblem = (data: AckProblemData) => {
    const problem = this.props.problem;
    return this.props.onProblemAck(problem, data);
  };

  onAlertItemClick = (showModal, hideModal, priority: string, startTime: string, age: string) => {
    const { problem } = this.props;
    const texts = this.props.texts ?? getPanelTexts();
    showModal(AlertModal, { onSubmit: hideModal, onDismiss: hideModal, problem, texts, priority, startTime, age });
  };

  onLinkIconClick = (event: React.MouseEvent, url: string) => {
    event.stopPropagation();
    // Add 'foldTabRow' query param so that the Iiris tab row panel stays folded
    const target = new URL(url, window.location.href);
    target.searchParams.set('foldTabRow', 'all');
    (window.top ?? window).location.href = target.toString();
  };

  renderLinkIcon(problem: ProblemDTO, texts: PanelTexts) {
    if (!problem.url || window.location.href.indexOf('http://localhost') !== -1) {
      return null;
    }
    // No need to show the icon when the link points to the current dashboard
    const linkUrl = new URL(problem.url, window.location.href);
    const currentUrl = new URL((window.top ?? window).location.href);
    const linkDashboard = linkUrl.searchParams.get('dashboard');
    const linkOrgId = linkUrl.searchParams.get('orgId');
    const isCurrentDashboard =
      linkUrl.origin + linkUrl.pathname === currentUrl.origin + currentUrl.pathname &&
      !!linkDashboard &&
      !!linkOrgId &&
      linkDashboard === currentUrl.searchParams.get('dashboard') &&
      linkOrgId === currentUrl.searchParams.get('orgId');
    if (isCurrentDashboard) {
      return null;
    }
    return (
      <Tooltip placement="bottom" content={texts.urlInfo}>
        <a onClick={(event) => this.onLinkIconClick(event, problem.url)}>
          <i className="fa fa-external-link"></i>
        </a>
      </Tooltip>
    );
  }

  render() {
    const { problem, panelOptions } = this.props;
    const texts = this.props.texts ?? getPanelTexts();
    const testAlert = isTestAlert(problem);
    const cardClass = cx('alert-rule-item', 'zbx-trigger-card', {
      'zbx-trigger-highlighted': panelOptions.highlightBackground,
      'iiris-active-test-incident': testAlert,
    });
    const descriptionClass = cx('alert-rule-item__text', {
      'zbx-description--newline': panelOptions.descriptionAtNewLine,
    });

    const problemSeverity = Number(problem.severity);
    let severityDesc: TriggerSeverity;
    severityDesc = _.find(panelOptions.triggerSeverity, (s) => s.priority === problemSeverity);
    if (problem.severity) {
      severityDesc = _.find(panelOptions.triggerSeverity, (s) => s.priority === problemSeverity);
    }

    const lastchange = formatLastChange(
      problem.timestamp,
      (panelOptions.customLastChangeFormat && panelOptions.lastChangeFormat) || IIRIS_TIME_FORMAT
    );
    const startTime = moment.unix(problem.timestamp).format(IIRIS_TIME_FORMAT);
    const age = moment.unix(problem.timestamp).locale(getPanelLanguage()).fromNow(true);

    const dsName = getDataSourceName(problem.datasource, this.state.datasourceNames);

    let newProblem = false;
    if (panelOptions.highlightNewerThan) {
      newProblem = isNewProblem(problem, panelOptions.highlightNewerThan);
    }
    const blink = panelOptions.highlightNewEvents && newProblem;

    let problemColor: string;
    if (problem.value === '0') {
      problemColor = panelOptions.okEventColor;
    } else if (panelOptions.markAckEvents && problem.acknowledged === '1') {
      problemColor = panelOptions.ackEventColor;
    } else {
      problemColor = severityDesc.color;
    }

    const cardStyle: CSSProperties = {};
    if (panelOptions.highlightBackground) {
      cardStyle.backgroundColor = problemColor;
    }

    return (
      <ModalController>
        {({ showModal, hideModal }) => (
          <li
            className={cardClass}
            style={cardStyle}
            onClick={() => this.onAlertItemClick(showModal, hideModal, severityDesc.severity, startTime, age)}
          >
            <AlertIcon
              problem={problem}
              color={problemColor}
              highlightBackground={panelOptions.highlightBackground}
              blink={blink}
            />
            <MaintenanceIcon problem={problem} />

            <div className="alert-rule-item__body">
              <div className="alert-rule-item__header">
                <div className="alert-rule-item__name">
                  <span className="zabbix-trigger-name">{problem.description}</span>
                  {(panelOptions.hostField || panelOptions.hostTechNameField) && (
                    <AlertHost problem={problem} panelOptions={panelOptions} />
                  )}
                  {panelOptions.hostIpField && problem.hostIp && (
                    <span className="zabbix-hostname">{problem.hostIp}</span>
                  )}
                  {panelOptions.hostGroups && <AlertGroup problem={problem} panelOptions={panelOptions} />}

                  {panelOptions.showTags && (
                    <span className="zbx-trigger-tags">
                      {problem.tags &&
                        problem.tags.map((tag) => (
                          <EventTag
                            key={tag.tag + tag.value}
                            tag={tag}
                            datasource={dsName}
                            highlight={tag.tag === problem.correlation_tag}
                            onClick={this.handleTagClick}
                          />
                        ))}
                    </span>
                  )}
                </div>

                <div className={descriptionClass}>
                  {panelOptions.statusField && <AlertStatus problem={problem} blink={blink} />}
                  {panelOptions.severityField && (
                    <AlertSeverity
                      severityDesc={severityDesc}
                      blink={blink}
                      testAlert={testAlert ? texts.testIncident : ''}
                      highlightBackground={panelOptions.highlightBackground}
                    />
                  )}
                  <span className="alert-rule-item__time">{panelOptions.ageField && texts.duration + ': ' + age}</span>
                  {panelOptions.descriptionField && !panelOptions.descriptionAtNewLine && (
                    <>
                      {panelOptions.allowDangerousHTML ? (
                        <span className="zbx-description" dangerouslySetInnerHTML={{ __html: problem.comments }} />
                      ) : (
                        <span className="zbx-description">{problem.comments}</span>
                      )}
                    </>
                  )}
                </div>

                {panelOptions.descriptionField && panelOptions.descriptionAtNewLine && (
                  <div className="alert-rule-item__text zbx-description--newline">
                    {panelOptions.allowDangerousHTML ? (
                      <span
                        className="alert-rule-item__info zbx-description"
                        dangerouslySetInnerHTML={{ __html: problem.comments }}
                      />
                    ) : (
                      <span className="alert-rule-item__info zbx-description">{problem.comments}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {panelOptions.showDatasourceName && (
              <div className="alert-rule-item__time zabbix-trigger-source">
                <span>
                  <i className="fa fa-database"></i>
                  {dsName}
                </span>
              </div>
            )}

            <div className="alert-rule-item__time zbx-trigger-lastchange">
              <span>{lastchange || 'last change unknown'}</span>
              <div className="trigger-info-block zbx-status-icons">
                {this.renderLinkIcon(problem, texts)}
                {problem.state === '1' && (
                  <Tooltip placement="bottom" content={problem.error}>
                    <span>
                      <i className="fa fa-question-circle"></i>
                    </span>
                  </Tooltip>
                )}
                {problem.eventid && (
                  <AlertAcknowledgesButton
                    problem={problem}
                    texts={texts}
                    onClick={(event) => {
                      event?.stopPropagation();
                      showModal(AckModal, {
                        ...getAckModalActionProps(problem),
                        severity: problemSeverity,
                        onSubmit: this.ackProblem,
                        onDismiss: hideModal,
                        texts,
                      });
                    }}
                  />
                )}
              </div>
            </div>
          </li>
        )}
      </ModalController>
    );
  }
}

interface AlertHostProps {
  problem: ProblemDTO;
  panelOptions: ProblemsPanelOptions;
}

function AlertHost(props: AlertHostProps) {
  const problem = props.problem;
  const panel = props.panelOptions;
  let host = '';
  if (panel.hostField && panel.hostTechNameField) {
    host = `${problem.host} (${problem.hostTechName})`;
  } else if (panel.hostField || panel.hostTechNameField) {
    host = panel.hostField ? problem.host : problem.hostTechName;
  }
  if (panel.hostProxy && problem.proxy) {
    host = `${problem.proxy}: ${host}`;
  }

  return (
    <span className="zabbix-hostname">
      {problem.maintenance && <i className="fa fa-wrench zbx-maintenance-icon"></i>}
      {host}
    </span>
  );
}

interface AlertGroupProps {
  problem: ProblemDTO;
  panelOptions: ProblemsPanelOptions;
}

function AlertGroup(props: AlertGroupProps) {
  const problem = props.problem;
  const panel = props.panelOptions;
  let groupNames = '';
  if (panel.hostGroups) {
    const groups = _.map(problem.groups, 'name').join(', ');
    groupNames += `[ ${groups} ]`;
  }

  return <span className="zabbix-hostname">{groupNames}</span>;
}

const DEFAULT_OK_COLOR = 'rgb(56, 189, 113)';
const DEFAULT_PROBLEM_COLOR = 'rgb(215, 0, 0)';

function AlertStatus(props) {
  const { problem, okColor, problemColor, blink } = props;
  const status = problem.value === '0' ? 'RESOLVED' : 'PROBLEM';
  const color: string = problem.value === '0' ? okColor || DEFAULT_OK_COLOR : problemColor || DEFAULT_PROBLEM_COLOR;
  const className = cx(
    'zbx-trigger-state',
    { 'alert-state-critical': problem.value === '1' },
    { 'alert-state-ok': problem.value === '0' },
    { 'zabbix-trigger--blinked': blink }
  );
  return (
    <span className={className} style={{ color: color }}>
      {status}
    </span>
  );
}

function AlertSeverity(props) {
  const { severityDesc, highlightBackground, blink, testAlert } = props;
  const className = cx('zbx-trigger-severity', { 'zabbix-trigger--blinked': blink });
  const style: CSSProperties = {};
  if (!highlightBackground) {
    style.color = severityDesc.color;
  }
  return (
    <span className={className} style={style}>
      {severityDesc.severity + (testAlert ? ' ' + testAlert : '')}
    </span>
  );
}

interface AlertAcknowledgesButtonProps {
  problem: ProblemDTO;
  onClick: (event?) => void;
  texts: PanelTexts;
}

class AlertAcknowledgesButton extends PureComponent<AlertAcknowledgesButtonProps> {
  handleClick = (event) => {
    this.props.onClick(event);
  };

  renderTooltipContent = () => {
    return <AlertAcknowledges problem={this.props.problem} onClick={this.handleClick} texts={this.props.texts} />;
  };

  render() {
    const { problem, texts } = this.props;
    let content = null;
    if (problem.acknowledges && problem.acknowledges.length) {
      content = (
        <Tooltip placement="bottom" content={this.renderTooltipContent} interactive>
          <span role="button" onClick={this.handleClick}>
            <i className="fa fa-comments"></i>
          </span>
        </Tooltip>
      );
    } else if (problem.showAckButton) {
      content = (
        <Tooltip placement="bottom" content={texts.acknowledgeProblem} interactive>
          <span role="button" onClick={this.handleClick}>
            <i className="fa fa-comments-o"></i>
          </span>
        </Tooltip>
      );
    }
    return content;
  }
}
