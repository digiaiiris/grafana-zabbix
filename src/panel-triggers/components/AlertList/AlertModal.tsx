import React from 'react';
import { Modal } from '@grafana/ui';
// eslint-disable-next-line
import moment from 'moment';
import { ProblemDTO } from '../../../datasource/types';
import { PanelTexts } from '../../localization';

interface Props {
  onDismiss(): void;
  problem: ProblemDTO;
  texts: PanelTexts;
  priority: string;
  startTime: string;
  age: string;
}

interface State {}

export class AlertModal extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
  }

  onDismiss = () => {
    this.props.onDismiss();
  };

  renderTitle(texts: PanelTexts) {
    return <div className="iiris-modal-title-text">{texts.information}</div>;
  }

  getDescriptionArray(eventObj: any) {
    const descriptionArray: string[][] = [];
    if (eventObj.comments) {
      // Normalize CRLF/CR to LF so pre-wrap renders line breaks without stray glyphs
      let description = eventObj.comments.replace(/\r\n?/g, '\n');
      const urlId = new RegExp('https?://');
      let startIndex = description.search(urlId);
      let endIndex = -1;

      while (startIndex > -1) {
        endIndex = description.slice(startIndex).search('\\s');
        endIndex = endIndex >= 0 ? startIndex + endIndex : description.length;
        const pairArray: string[] = [];
        pairArray.push(description.substring(0, startIndex));
        pairArray.push(description.substring(startIndex, endIndex));
        descriptionArray.push(pairArray);
        description = description.substring(endIndex);
        startIndex = description.search(urlId);
      }
      if (description) {
        descriptionArray.push([description, '']);
      }
    }
    return descriptionArray;
  }

  render() {
    const { problem, texts, priority, startTime, age } = this.props;
    return (
      <Modal
        isOpen={true}
        ariaLabel={texts.information}
        title={this.renderTitle(texts)}
        onDismiss={this.onDismiss}
        className="iiris-modal-box"
      >
        <div className="iiris-modal-content">
          <div className="iiris-event-table full-width-container">
            <table className="table">
              <tbody>
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                    {texts.priority}
                  </td>
                  <td>{priority}</td>
                </tr>
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                    {texts.startTime}
                  </td>
                  <td>{startTime}</td>
                </tr>
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                    {texts.duration}
                  </td>
                  <td>{age}</td>
                </tr>
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">{texts.title}</td>
                  <td>{problem.name}</td>
                </tr>
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                    {texts.description}
                  </td>
                  <td className="iiris-table-description-cell">
                    {this.getDescriptionArray(problem).map((pairArray: any[], idx: number) => {
                      return (
                        <span key={idx}>
                          <span>{pairArray[0]}</span>
                          {pairArray[1] && (
                            <a href={pairArray[1]} rel="noreferrer" target="_blank">
                              {pairArray[1]}
                            </a>
                          )}
                        </span>
                      );
                    })}
                  </td>
                </tr>
                {problem.url && (
                  <tr>
                    <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                      {texts.dashboard}
                    </td>
                    <td>
                      <a href={problem.url} target="_top">
                        {problem.url}
                      </a>
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                    {texts.eventId}
                  </td>
                  <td>{problem.eventid}</td>
                </tr>
                {problem.acknowledges?.length > 0 && (
                  <tr>
                    <td className="iiris-table-title-cell iiris-cell-width-10 iiris-table-cell-no-wrap">
                      {texts.acknowledgements}
                    </td>
                    <td>
                      <table className="iiris-inner-table">
                        <tbody>
                          {problem.acknowledges.map((acknowledge: any, idx: number) => {
                            return (
                              <tr key={idx}>
                                <td>{moment.unix(acknowledge.clock).format('DD.MM.YYYY HH:mm:ss')}</td>
                                <td>{acknowledge.message}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    );
  }
}
